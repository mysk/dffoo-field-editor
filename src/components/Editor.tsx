'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Button,
  Dialog,
  DialogClose,
  FitIcon,
  GameIcon,
  gameIconSrc,
  IconButton,
  ImageIcon,
  Menu,
  MenuItem,
  Popover,
  RedoIcon,
  Tooltip,
  UndoIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from '../ui';
import { fieldMapFor, mapName, mapsOf } from '../lib/field-map';
import { GAME_HEX_FRAME, TORSION_ASPECT, TORSION_WIDTH, characterImageSrc, siteIcon, stairsIcon, torsionSrc } from '../lib/game-icons';
import { EMPTY_RESOURCES, loadResources, type Resources } from '../lib/resources';
import { checkFields, type NameTables } from '../lib/field/check';
import type { Difficulty } from '../lib/field/difficulty';
import { HEX_EVEN_COLUMN_SHIFT, HEX_HALF_HEIGHT, HEX_HALF_WIDTH, HEX_STEP_X, HEX_STEP_Y, fieldImageRect, hexOutline, hexPixel } from '../lib/field/hex';
import { allyOf, type FieldFile, type FieldSiteFile } from '../lib/field/schema';
import { imageSrc } from '../lib/images';
import { SITE_NAME, tabTitle } from '../lib/site';
import { addSite, gateRequirement, moveHex, questHexes, revealedWith, siteAt, siteLabel, fieldFileName, levelOf, sameHex, tidyPaths, type HexAt } from '../lib/edit';
import { PathHex, SelectionPanel, SitePanel, type BattleTab } from './SitePanel';
import { MapPicker } from './MapPicker';
import { NewField } from './NewField';
import { LoadField, readLink } from './LoadField';
import { SaveField } from './SaveField';
import styles from './Editor.module.css';

/** The name plate and buttons over the top of the map, in pixels. */
const HUD_HEIGHT = 72;

const COLS = 20;
const ROWS = 18;
const HISTORY = 100;
const MERGE_MS = 500;
const LEGEND_KEY = 'field-editor.legend';
const MIN_ZOOM = HEX_STEP_X * 4;
const MAX_ZOOM = HEX_STEP_X * 48;
/** Fitting a map with few sites still leaves room to build around them. */
const MIN_FIT = HEX_STEP_X * 12;

const SPRITE_SIZE = 92;
const CHARA_BUBBLE_SIZE = 68;
const CHARA_BUBBLE_X = -20;
const CHARA_BUBBLE_Y = -16;
const CHARA_FACE_SIZE = 104;
const CHARA_FACE_X = 20;
const CHARA_FACE_Y = 14;

const BADGE_SIZE = 50;
const BADGE_INSET = 4;

/** The game's hex frames are scaled so their line box covers one cell exactly. */
const FRAME_SCALE_X = (HEX_HALF_WIDTH * 2) / GAME_HEX_FRAME.width;
const FRAME_SCALE_Y = (HEX_HALF_HEIGHT * 2) / GAME_HEX_FRAME.height;
const FRAME_WIDTH = GAME_HEX_FRAME.size * FRAME_SCALE_X;
const FRAME_HEIGHT = GAME_HEX_FRAME.size * FRAME_SCALE_Y;
const FRAME_CENTRE_X = (GAME_HEX_FRAME.left + GAME_HEX_FRAME.width / 2) * FRAME_SCALE_X;
const FRAME_CENTRE_Y = (GAME_HEX_FRAME.top + GAME_HEX_FRAME.height / 2) * FRAME_SCALE_Y;

const LEGEND: { icon: string; label: string }[] = [
  { icon: 'cutscene', label: 'Cutscene' },
  { icon: 'helmet-silver', label: 'Battle' },
  { icon: 'helmet-gold', label: 'Strong Enemy' },
  { icon: 'helmet-green', label: 'Side Quest' },
  { icon: 'treasure', label: 'Treasure' },
  { icon: 'gate', label: 'Gate' },
  { icon: stairsIcon('down'), label: 'Stairs' },
];

interface Camera {
  cx: number;
  cy: number;
  /** Width of the view, in map pixels. Height follows the map's shape. */
  width: number;
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * What a click or a drag on the map does. Picking opens one hex, and a drag moves the map. Laying path puts a path on
 * every empty hex touched, and selecting gathers hexes to change together; in both, a drag works on hexes instead.
 */
type Tool = 'pick' | 'path' | 'select';

const hexClass = (...names: (string | false | undefined)[]) => [styles.hex, ...names].filter(Boolean).join(' ');

/** The hexes that appear together when the quest at `at` is cleared, the hex whose clear made it appear, and where it leads if it is stairs. */
function revealLinks(file: FieldFile, at: HexAt | null): { reveals: HexAt[]; revealer: HexAt | null; leadsTo: HexAt | null } {
  if (!at) return { reveals: [], revealer: null, leadsTo: null };
  const rows = questHexes(file).filter((row) => row.site >= 0);
  const here = rows.find((row) => sameHex(row.hex, at));
  if (!here) return { reveals: [], revealer: null, leadsTo: null };
  const reveals = rows.filter((row) => file.sites[row.site].revealed_by === here.questId).map((row) => row.hex);
  const revealedBy = file.sites[here.site].revealed_by;
  const site = file.sites[here.site];
  const revealer = revealedBy == null ? null : rows.find((row) => row.questId === revealedBy)?.hex ?? null;
  return { reveals, revealer, leadsTo: site.kind === 'stairs' ? site.to : null };
}

/** What the hover readout says about a hex. */
type Names = Pick<Resources, 'talks' | 'characters'>;

function hoverText(file: FieldFile, at: HexAt, names: Names): string {
  const tip = hexTip(file, at, names);
  if (!tip) return 'Empty';
  const { reveals } = revealLinks(file, at);
  return reveals.length > 0 ? `${tip} · reveals ${reveals.length} ${reveals.length === 1 ? 'hex' : 'hexes'}` : tip;
}

function hexTip(file: FieldFile, at: HexAt, names: Names): string | null {
  const index = siteAt(file, at);
  if (index < 0) return null;
  const site = file.sites[index];
  const label = siteLabel(file, index, names.talks);
  if (site.kind === 'gate') {
    const requirements = site.opens_when.map((id) => gateRequirement(file, id, names));
    return `Gate · Requirements: ${requirements.join(', ') || 'none'}`;
  }
  if (site.kind === 'stairs' && !sameHex(site.to, at)) return `${label} to ${site.to[0]}, ${site.to[1]} on ${mapName(site.to[2])}`;
  return label;
}

/** A cell is on the map only when its whole outline lies inside the painting. */
function onMap(x: number, y: number, rect: Box): boolean {
  return hexOutline(x, y).split(' ').every((pair) => {
    const [px, py] = pair.split(',').map(Number);
    return px >= rect.x && py >= rect.y && px <= rect.x + rect.width && py <= rect.y + rect.height;
  });
}

function namesOf(resources: Resources): NameTables | null {
  if (!resources.characters.length) return null;
  const map = (rows: { id: number; name: string }[]) => new Map(rows.map((row) => [row.id, row.name]));
  return {
    characters: map(resources.characters),
    enemies: map(resources.enemies),
    abilities: map(resources.abilities),
    summons: map(resources.summons),
    talks: map(resources.talks),
    stages: new Set(resources.stages.map((stage) => stage.id)),
    items: new Map(resources.items.map((item) => [`${item.item_type}:${item.item_id}`, item.name])),
  };
}

function clampZoom(width: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, width));
}

/** A view that frames every site on a map, or the painting when it is empty. */
/** The whole field in view. `covered` is the share of the height the controls along the top hide; only hexes are kept clear of it. */
function fitCamera(file: FieldFile, level: number, image: Box | null, aspect: number, covered: number): Camera {
  const points = questHexes(file).filter((row) => levelOf(row.hex) === level).map((row) => hexPixel(row.hex[0], row.hex[1]));
  const box: Box = points.length
    ? (() => {
        const pad = HEX_STEP_X;
        const minX = Math.min(...points.map((point) => point.cx)) - pad;
        const maxX = Math.max(...points.map((point) => point.cx)) + pad;
        const minY = Math.min(...points.map((point) => point.cy)) - pad;
        const maxY = Math.max(...points.map((point) => point.cy)) + pad;
        return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
      })()
    : image ?? { x: 0, y: 0, width: HEX_STEP_X * 12, height: HEX_STEP_Y * 10 };
  const safeAspect = Math.max(aspect, 0.35);
  const hidden = points.length ? covered : 0;
  const width = clampZoom(Math.max(MIN_FIT, Math.max(box.width, box.height / (safeAspect * (1 - hidden))) * 1.08));
  return { cx: box.x + box.width / 2, cy: box.y + box.height / 2 - (hidden / 2) * width * aspect, width };
}

export function Editor() {
  const [resources, setResources] = useState<Resources>(EMPTY_RESOURCES);
  const [resourceNote, setResourceNote] = useState('');
  const [file, setFile] = useState<FieldFile | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [battleTab, setBattleTab] = useState<BattleTab>('enemies');
  const inspectorRef = useRef<HTMLElement>(null);
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [loadErrors, setLoadErrors] = useState<string[]>([]);
  /** Which of the field's maps is on screen. */
  const [level, setLevel] = useState(0);
  /** The stairs whose destination the next clicked hex sets. */
  const [linking, setLinking] = useState<number | null>(null);
  /** The hex whose site the next clicked empty hex takes. */
  const [moving, setMoving] = useState<HexAt | null>(null);
  const [moveError, setMoveError] = useState('');
  const [at, setAt] = useState<HexAt | null>(null);
  const [tool, setTool] = useState<Tool>('pick');
  /** Hexes selected together, on the map in view. */
  const [picked, setPicked] = useState<HexAt[]>([]);
  const [cursor, setCursor] = useState<HexAt | null>(null);
  const [hover, setHover] = useState<HexAt | null>(null);
  const [cursorNote, setCursorNote] = useState('');
  const [showImage, setShowImage] = useState(true);
  const [legendOpen, setLegendOpen] = useState(false);
  const [narrow, setNarrow] = useState(false);
  /** Too little room for New, Load and Save beside the logo: they fold into one menu. */
  const [tight, setTight] = useState(false);
  const [past, setPast] = useState<FieldFile[]>([]);
  const [future, setFuture] = useState<FieldFile[]>([]);
  const [camera, setCamera] = useState<Camera | null>(null);
  const [aspect, setAspect] = useState(0.7);
  const editedAt = useRef(0);
  const lastOpen = useRef<{ file: FieldFile; level: number } | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<Camera | null>(null);
  const dragged = useRef(false);
  const pan = useRef<{ id: number; x: number; y: number; cx: number; cy: number; moved: boolean; stroke: boolean } | null>(null);
  /** The file as the last edit left it, for a drag that edits again before the page has drawn. */
  const fileRef = useRef<FieldFile | null>(null);
  cameraRef.current = camera;
  fileRef.current = file;

  const fieldMap = file ? fieldMapFor(file.field, level) : null;
  // A map the file uses is listed even when the client has no painting for it.
  const levels = file
    ? [...new Set([0, ...mapsOf(file.field).map((map) => map.level), ...file.sites.map((site) => site.level ?? 0)])].sort((a, b) => a - b)
    : [0];

  useEffect(() => {
    loadResources()
      .then((loaded) => {
        setResources(loaded);
        setResourceNote('');
      })
      .catch((error: unknown) => {
        setResourceNote(error instanceof Error ? error.message : 'Could not load resources.');
      });
  }, []);

  useEffect(() => {
    if (window.localStorage.getItem(LEGEND_KEY) === 'open') setLegendOpen(true);
  }, []);

  useEffect(() => {
    const query = window.matchMedia('(max-width: 960px)');
    const tighter = window.matchMedia('(max-width: 1320px)');
    const apply = () => {
      setNarrow(query.matches);
      setTight(tighter.matches);
    };
    apply();
    query.addEventListener('change', apply);
    tighter.addEventListener('change', apply);
    return () => {
      query.removeEventListener('change', apply);
      tighter.removeEventListener('change', apply);
    };
  }, []);

  const problems = useMemo(
    () => (file ? checkFields([{ name: fieldFileName(file.field), data: file }], namesOf(resources)) : []),
    [file, resources],
  );

  const characters = useMemo(() => new Map(resources.characters.map((character) => [character.id, character])), [resources.characters]);

  function open(next: FieldFile, onLevel?: number) {
    // An open map is its own step in the browser's history, so Back leads to the list of maps.
    if (!window.history.state?.map) window.history.pushState({ map: true }, '');
    show(tidyPaths(next), onLevel ?? next.sites.find((site) => site.revealed_by === null)?.level ?? 0);
  }

  /** Back to the list of maps. A changed map asks first, since nothing keeps it. */
  function goHome() {
    if (past.length > 0) setLeaving(true);
    else leave();
  }

  function leave() {
    show(null, 0);
    if (window.history.state?.map) window.history.back();
  }

  function show(next: FieldFile | null, onLevel: number) {
    setFile(next);
    setLevel(onLevel);
    setLeaving(false);
    setSaving(false);
    setHover(null);
    setLinking(null);
    setMoving(null);
    setPast([]);
    setFuture([]);
    editedAt.current = 0;
    setCreating(false);
    setLoadErrors([]);
    setAt(null);
    setTool('pick');
    setPicked([]);
    setCursor(null);
    setCamera(null);
  }

  function edit(next: FieldFile) {
    if (!file) {
      setFile(next);
      return;
    }
    const now = Date.now();
    if (now - editedAt.current >= MERGE_MS) setPast((prev) => [...prev, file].slice(-HISTORY));
    editedAt.current = now;
    setFuture([]);
    setFile(next);
  }

  function undo() {
    if (!file || past.length === 0) return;
    const previous = past[past.length - 1];
    setPast(past.slice(0, -1));
    setFuture((next) => [file, ...next].slice(0, HISTORY));
    setFile(previous);
    editedAt.current = 0;
  }

  function redo() {
    if (!file || future.length === 0) return;
    const [next, ...rest] = future;
    setFuture(rest);
    setPast((prev) => [...prev, file].slice(-HISTORY));
    setFile(next);
    editedAt.current = 0;
  }

  function showLevel(next: number) {
    if (next === level) return;
    setLevel(next);
    setAt(null);
    setPicked([]);
    setCursor(null);
    setHover(null);
    setCamera(null);
  }

  /**
   * Select a hex, changing map when it is on another one. Picking where stairs lead ends here too. With `add`, or
   * while selecting, the hex joins or leaves the hexes selected together instead.
   */
  function select(hex: HexAt, add = false) {
    if (moving && file) {
      const next = moveHex(file, moving, hex);
      if (next === file) {
        if (!sameHex(moving, hex)) setMoveError('That hex is taken. Pick an empty one.');
        return;
      }
      setMoving(null);
      edit(next);
    } else if (linking !== null && file) {
      const site = file.sites.find((entry) => entry.kind === 'stairs' && entry.quest_id === linking);
      setLinking(null);
      if (site?.kind === 'stairs') {
        edit({ ...file, sites: file.sites.map((entry) => (entry === site ? { ...site, to: [hex[0], hex[1], levelOf(hex)] } : entry)) });
      }
    } else if (file && tool === 'path' && siteAt(file, hex) < 0) {
      layPath(hex);
      return;
    } else if (file && (add || tool === 'select') && levelOf(hex) === level) {
      if (siteAt(file, hex) < 0) return;
      // The hex already open counts as selected, so adding a second one gives two.
      const base = picked.length || !at || siteAt(file, at) < 0 ? picked : [at];
      setPicked(base.some((own) => sameHex(own, hex)) ? base.filter((own) => !sameHex(own, hex)) : [...base, hex]);
      setAt(null);
      setCursor(hex);
      return;
    }
    // Clicking something while laying path ends it, and opens what was clicked.
    setTool('pick');
    setPicked([]);
    showLevel(levelOf(hex));
    setAt(hex);
    setCursor(hex);
  }

  /** Put a path on an empty hex. */
  function layPath(hex: HexAt) {
    const current = fileRef.current;
    if (!current) return;
    const next = addSite(current, 'path', hex);
    if (next === current) return;
    fileRef.current = next;
    edit(next);
  }

  /** What a drag does to the hex under the pointer while laying path or selecting. */
  function strokeAt(clientX: number, clientY: number) {
    const [x, y] = document.elementFromPoint(clientX, clientY)?.getAttribute('data-hex')?.split(',').map(Number) ?? [];
    if (x === undefined || y === undefined) return;
    const hex: HexAt = [x, y, level];
    if (tool === 'path') layPath(hex);
    else if (fileRef.current && siteAt(fileRef.current, hex) >= 0) {
      setAt(null);
      setPicked((own) => (own.some((entry) => sameHex(entry, hex)) ? own : [...own, hex]));
    }
  }

  function chooseTool(next: Tool) {
    setLinking(null);
    setMoving(null);
    setTool(next);
    if (next === 'path') {
      setAt(null);
      setPicked([]);
    }
    if (next === 'select' && file && at && siteAt(file, at) >= 0) {
      setPicked([at]);
      setAt(null);
    }
  }

  function closeInspector() {
    setAt(null);
    setPicked([]);
    setCursor(null);
    mapRef.current?.querySelector('svg')?.focus();
  }

  function toggleLegend() {
    setLegendOpen((open) => {
      const next = !open;
      window.localStorage.setItem(LEGEND_KEY, next ? 'open' : 'closed');
      return next;
    });
  }

  function moveCursor(next: HexAt, columns: number, rows: number) {
    const hex: HexAt = [Math.max(0, Math.min(columns - 1, next[0])), Math.max(0, Math.min(rows - 1, next[1])), level];
    setCursor(hex);
    if (!file) return;
    const tip = hexTip(file, hex, resources);
    setCursorNote(tip ?? `Empty hex ${hex[0]}, ${hex[1]}`);
  }

  function zoomBy(factor: number) {
    const current = cameraRef.current;
    if (!current) return;
    setCamera({ ...current, width: clampZoom(current.width * factor) });
  }

  useEffect(() => {
    // Editing the address bar changes the hash without reloading, so listen as well as reading it once.
    let generation = 0;
    function loadFromHash() {
      const token = new URLSearchParams(window.location.hash.replace(/^#/, '')).get('f');
      if (!token) return;
      const current = ++generation;
      void readLink(token).then((result) => {
        if (current !== generation) return;
        // The address bar is not kept in sync with edits, so drop the stale link; Save makes a fresh one.
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        if ('errors' in result) {
          setLoadErrors(result.errors);
          setLoading(true);
        } else open(result.file);
      });
    }
    loadFromHash();
    window.addEventListener('hashchange', loadFromHash);
    return () => {
      generation += 1;
      window.removeEventListener('hashchange', loadFromHash);
    };
  }, []);

  // Back leaves the map, asking first if it was changed. Forward opens it again.
  useEffect(() => {
    if (file) lastOpen.current = { file, level };
    function onPopState() {
      const onMap = Boolean(window.history.state?.map);
      if (file && !onMap) {
        if (past.length > 0) {
          window.history.pushState({ map: true }, '');
          setLeaving(true);
        } else show(null, 0);
      } else if (!file && onMap && lastOpen.current) show(lastOpen.current.file, lastOpen.current.level);
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [file, level, past]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (creating || loading || saving || !file) return;
      if (event.key === 'Escape' && !event.defaultPrevented) {
        const target = event.target as HTMLElement | null;
        const inField = target?.closest?.('input, textarea, select, [role="listbox"], [role="dialog"]');
        if ((linking !== null || moving) && !inField) {
          event.preventDefault();
          setLinking(null);
          setMoving(null);
          return;
        }
        if (tool !== 'pick' && !inField) {
          event.preventDefault();
          setTool('pick');
          return;
        }
        if ((at || picked.length) && !inField) {
          event.preventDefault();
          closeInspector();
        }
        return;
      }
      const key = event.key.toLowerCase();
      if (!(event.ctrlKey || event.metaKey) || (key !== 'z' && key !== 'y')) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      event.preventDefault();
      if (key === 'z' && !event.shiftKey) undo();
      else redo();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [creating, loading, saving, file, past, future, at, linking, moving, tool, picked]);

  useEffect(() => {
    const el = mapRef.current;
    if (!el) return;
    const measure = () => setAspect(el.clientHeight / Math.max(1, el.clientWidth));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    const onWheel = (event: WheelEvent) => {
      const current = cameraRef.current;
      if (!current) return;
      event.preventDefault();
      const rect = el.getBoundingClientRect();
      const height = current.width * (rect.height / Math.max(1, rect.width));
      const left = current.cx - current.width / 2;
      const top = current.cy - height / 2;
      if (event.ctrlKey || event.metaKey) {
        const factor = Math.exp(event.deltaY * 0.0015);
        const width = clampZoom(current.width * factor);
        const scale = width / current.width;
        const pointerX = left + ((event.clientX - rect.left) / rect.width) * current.width;
        const pointerY = top + ((event.clientY - rect.top) / rect.height) * height;
        const nextLeft = pointerX - (pointerX - left) * scale;
        const nextTop = pointerY - (pointerY - top) * scale;
        const nextHeight = width * (rect.height / Math.max(1, rect.width));
        setCamera({ width, cx: nextLeft + width / 2, cy: nextTop + nextHeight / 2 });
        return;
      }
      setCamera({
        width: current.width,
        cx: current.cx + event.deltaX * (current.width / rect.width),
        cy: current.cy + event.deltaY * (height / rect.height),
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      observer.disconnect();
      el.removeEventListener('wheel', onWheel);
    };
  }, [file]);

  // Frame the field once the map has a real size. A later pan or zoom is left alone.
  useLayoutEffect(() => {
    const el = mapRef.current;
    if (!file || camera || !el || el.clientWidth === 0) return;
    const image = fieldMap ? fieldImageRect(fieldMap.scale, fieldMap.scaleY) : null;
    setCamera(fitCamera(file, level, image, el.clientHeight / el.clientWidth, HUD_HEIGHT / el.clientHeight));
  }, [file, level, camera, fieldMap, aspect]);

  // Keep the selected hex out from under the inspector.
  useLayoutEffect(() => {
    const el = mapRef.current;
    const current = cameraRef.current;
    if (!at || !el || !current || el.clientWidth === 0) return;
    const { cx, cy } = hexPixel(at[0], at[1]);
    const height = current.width * (el.clientHeight / el.clientWidth);
    const phone = window.matchMedia('(max-width: 760px)').matches;
    if (phone) {
      const py = (cy - (current.cy - height / 2)) / height * el.clientHeight;
      const limit = el.clientHeight * 0.38;
      if (py > limit) setCamera({ ...current, cy: current.cy + (py - limit + 24) * (height / el.clientHeight) });
      return;
    }
    const px = (cx - (current.cx - current.width / 2)) / current.width * el.clientWidth;
    const limit = el.clientWidth - (inspectorRef.current?.offsetWidth ?? 0) - 50;
    if (px > limit) setCamera({ ...current, cx: current.cx + (px - limit + 48) * (current.width / el.clientWidth) });
  }, [at]);

  const fieldName = file ? resources.fields.find((row) => row.id === file.field)?.name : undefined;
  const mapTitle = file ? fieldName ?? `Field ${file.field}` : undefined;
  useEffect(() => {
    document.title = tabTitle(mapTitle);
  }, [mapTitle]);
  const identity = file ? `${mapTitle} (#${file.field})` : '';

  const title = (
    <header className={styles.hero}>
      <img className={styles.world} src={imageSrc('title/world.webp')} alt="" />
      <h1 className={styles.title}>
        <img src={imageSrc('title/logo.png')} alt="DISSIDIA FINAL FANTASY OPERA OMNIA" width={441} height={181} />{' '}
        <span className="gold-text">{SITE_NAME}</span>
      </h1>
      <div className={styles.heroNote}>
        {resourceNote && (
          <span className={styles.chip} data-tone="danger" title={resourceNote}>
            Resources Unavailable
          </span>
        )}
        {!file && <Button variant="primary" className="game-button" onClick={() => setLoading(true)}>Load</Button>}
      </div>
    </header>
  );

  const hud = file && (
    <header className={styles.hud}>
      <div className={styles.lead}>
        <button type="button" className={styles.home} title="All Maps" onClick={goHome}>
          <img src={imageSrc('title/logo-small.png')} alt="All Maps" width={341} height={140} />
        </button>
        {!narrow && tight && (
          <Menu trigger={<Button className="game-button">Map</Button>}>
            <MenuItem onClick={() => setCreating(true)}>New</MenuItem>
            <MenuItem onClick={() => setLoading(true)}>Load</MenuItem>
            <MenuItem onClick={() => setSaving(true)}>Save</MenuItem>
          </Menu>
        )}
        {!narrow && !tight && (
          <div className={styles.tools} role="group" aria-label="This Map">
            <Button className="game-button" onClick={() => setCreating(true)}>New</Button>
            <Button className="game-button" onClick={() => setLoading(true)}>Load</Button>
            <Button variant="primary" className="game-button" onClick={() => setSaving(true)}>Save</Button>
          </div>
        )}
      </div>
      <h1 className={styles.plate} title={identity}>
        <img src={gameIconSrc('name-plate')} alt="" />
        <span className={styles.plateName}>{mapTitle}</span>{' '}
        <span className={`${styles.plateId} gold-text`}>#{file.field}</span>
      </h1>
      <div className={styles.controls}>
        <div className={styles.status}>
          {resourceNote && (
            <span className={styles.chip} data-tone="danger" title={resourceNote}>
              Resources Unavailable
            </span>
          )}
          {!resourceNote && problems.length === 0 && (
            <span className={`${styles.chip} gold-text`} data-tone="ok">
              {file.sites.length} {file.sites.length === 1 ? 'site' : 'sites'}
            </span>
          )}
          {problems.length > 0 && (
            <Popover
              align="end"
              title={`${problems.length} ${problems.length === 1 ? 'problem' : 'problems'}`}
              description="Choose one to show it on the map."
              trigger={
                <button type="button" className={styles.chip} data-tone="warning">
                  {problems.length} {problems.length === 1 ? 'problem' : 'problems'}
                </button>
              }
            >
              <ul className={styles.problemList}>
                {problems.map((problem) => {
                  const { hex, hexes } = problem;
                  return (
                    <li key={problem.message}>
                      <button
                        type="button"
                        disabled={!hex}
                        onClick={() => {
                          if (!hex) return;
                          setLinking(null);
                          setMoving(null);
                          setTool('pick');
                          showLevel(levelOf(hex));
                          // A problem about several hexes selects them all, ready to be set together.
                          setAt(hexes && hexes.length > 1 ? null : hex);
                          setPicked(hexes && hexes.length > 1 ? hexes : []);
                          setCursor(hex);
                        }}
                      >
                        {problem.message}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Popover>
          )}
          <span className="sr-only" role="status">
            {resourceNote
              || (problems.length
                ? `${problems.length} ${problems.length === 1 ? 'problem' : 'problems'}: ${problems.map((problem) => problem.message).join('. ')}`
                : `${file.sites.length} ${file.sites.length === 1 ? 'site' : 'sites'}, no problems found.`)}
          </span>
        </div>
        {narrow ? (
          <Menu trigger={<Button className="game-button">Menu</Button>}>
            <MenuItem onClick={goHome}>All Maps</MenuItem>
            <MenuItem onClick={() => setCreating(true)}>New</MenuItem>
            <MenuItem onClick={() => setLoading(true)}>Load</MenuItem>
            <MenuItem onClick={() => setSaving(true)}>Save</MenuItem>
            <MenuItem onClick={() => chooseTool('path')}>Lay Path</MenuItem>
            <MenuItem onClick={() => chooseTool('select')}>Select Hexes</MenuItem>
            <MenuItem disabled={past.length === 0} onClick={undo}>Undo</MenuItem>
            <MenuItem disabled={future.length === 0} onClick={redo}>Redo</MenuItem>
          </Menu>
        ) : (
          <div className={styles.group}>
            <IconButton size="sm" variant="secondary" label="Undo" title="Undo (Ctrl+Z)" icon={<UndoIcon size={16} />} disabled={past.length === 0} onClick={undo} />
            <IconButton size="sm" variant="secondary" label="Redo" title="Redo (Ctrl+Y)" icon={<RedoIcon size={16} />} disabled={future.length === 0} onClick={redo} />
            <Button className="game-button" data-tone={tool === 'path' ? 'danger' : undefined} aria-pressed={tool === 'path'} onClick={() => chooseTool(tool === 'path' ? 'pick' : 'path')}>Lay Path</Button>
            <Button className="game-button" data-tone={tool === 'select' ? 'danger' : undefined} aria-pressed={tool === 'select'} onClick={() => chooseTool(tool === 'select' ? 'pick' : 'select')}>Select Hexes</Button>
          </div>
        )}
      </div>
    </header>
  );

  const dialogs = (
    <>
      <NewField open={creating} onOpenChange={setCreating} onCreate={open} />
      <LoadField
        open={loading}
        notice={loadErrors}
        onOpenChange={(open) => {
          setLoading(open);
          if (!open) setLoadErrors([]);
        }}
        onOpen={(next) => {
          setLoading(false);
          open(next);
        }}
      />
      <Dialog
        open={leaving}
        onOpenChange={setLeaving}
        className="game-window"
        title="Leave this map?"
        description="Changes you have not saved will be lost."
        actions={
          <>
            <DialogClose render={<Button variant="outline" />}>Keep Editing</DialogClose>
            <Button variant="danger" className="game-button" data-tone="danger" onClick={leave}>Leave</Button>
          </>
        }
      />
      <SaveField open={saving} onOpenChange={setSaving} file={file} problems={problems.map((problem) => problem.message)} />
    </>
  );

  if (!file) {
    return (
      <div className={styles.app}>
        {title}
        <main className={styles.start}>
          <h2 className="sr-only">Choose a Map to Build</h2>
          <MapPicker onCreate={open} />
        </main>
        {dialogs}
      </div>
    );
  }

  const image = fieldMap ? fieldImageRect(fieldMap.scale, fieldMap.scaleY) : null;
  const view = image ?? {
    x: 0,
    y: 0,
    width: Math.max(hexPixel(COLS - 1, 0).cx + HEX_STEP_X, 0) + 80,
    height: Math.max(hexPixel(0, ROWS - 1).cy + HEX_STEP_Y + HEX_EVEN_COLUMN_SHIFT, 0) + 80,
  };
  const columns = image ? Math.ceil((image.x + image.width) / HEX_STEP_X) + 2 : COLS;
  const rows = image ? Math.ceil((image.y + image.height) / HEX_STEP_Y) + 2 : ROWS;
  const shown = camera ?? fitCamera(file, level, image, aspect, 0);
  const here = (hex: HexAt) => levelOf(hex) === level;
  const viewHeight = shown.width * aspect;
  const chosen = picked.filter((hex) => here(hex) && siteAt(file, hex) >= 0);
  const links = revealLinks(file, hover ?? at);
  const onLevel = file.sites.filter((site) => (site.level ?? 0) === level);

  return (
    <div className={styles.app}>
      {hud}
      <main className={styles.workspace}>
        <div className={fieldMap && showImage ? `${styles.map} ${styles.hasOverlay}` : styles.map}>
          <div
            ref={mapRef}
            className={styles.mapSurface}
            onPointerDown={(event) => {
              if (event.button !== 0 || (event.target as HTMLElement).closest('button')) return;
              const current = cameraRef.current ?? shown;
              pan.current = { id: event.pointerId, x: event.clientX, y: event.clientY, cx: current.cx, cy: current.cy, moved: false, stroke: tool !== 'pick' && linking === null && !moving };
            }}
            onPointerMove={(event) => {
              const drag = pan.current;
              const el = mapRef.current;
              if (!drag || drag.id !== event.pointerId || !el) return;
              const dx = event.clientX - drag.x;
              const dy = event.clientY - drag.y;
              if (!drag.moved) {
                if (Math.hypot(dx, dy) <= 4) return;
                // Capturing on press would retarget the click to this element, so a plain click never reaches the hex.
                drag.moved = true;
                event.currentTarget.setPointerCapture(event.pointerId);
                if (drag.stroke) strokeAt(drag.x, drag.y);
              }
              if (drag.stroke) {
                strokeAt(event.clientX, event.clientY);
                return;
              }
              const current = cameraRef.current ?? shown;
              const height = current.width * (el.clientHeight / Math.max(1, el.clientWidth));
              setCamera({
                width: current.width,
                cx: drag.cx - dx * (current.width / el.clientWidth),
                cy: drag.cy - dy * (height / el.clientHeight),
              });
            }}
            onPointerUp={(event) => {
              if (pan.current?.id === event.pointerId && pan.current.moved) {
                dragged.current = true;
                window.setTimeout(() => {
                  dragged.current = false;
                }, 0);
              }
              pan.current = null;
            }}
          >
            <svg
              tabIndex={0}
              role="application"
              aria-roledescription="map"
              aria-label={`${levels.length > 1 ? `${mapName(level)} of field` : 'Map of field'} ${file.field}. Arrow keys move between hexes. Enter selects the hex.`}
              viewBox={`${shown.cx - shown.width / 2} ${shown.cy - viewHeight / 2} ${shown.width} ${viewHeight}`}
              onKeyDown={(event) => {
                const key = event.key;
                if (key !== 'ArrowUp' && key !== 'ArrowDown' && key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'Enter' && key !== ' ') return;
                event.preventDefault();
                const from = cursor ?? at ?? [1, 1];
                if (key === 'Enter' || key === ' ') {
                  select([from[0], from[1], level]);
                  return;
                }
                const step: HexAt = key === 'ArrowUp' ? [from[0], from[1] - 1]
                  : key === 'ArrowDown' ? [from[0], from[1] + 1]
                    : key === 'ArrowLeft' ? [from[0] - 1, from[1]]
                      : [from[0] + 1, from[1]];
                moveCursor(step, columns, rows);
              }}
              onKeyUp={(event) => {
                // Tabbing onto the map: outline the hex the arrow keys will start from.
                if (event.key === 'Tab' && !cursor) moveCursor(at ?? [1, 1], columns, rows);
              }}
            >
              <defs>
                <radialGradient id="event-fill">
                  <stop offset="0%" className={styles.eventFillCentre} />
                  <stop offset="60%" className={styles.eventFillMiddle} />
                  <stop offset="100%" className={styles.eventFillEdge} />
                </radialGradient>
                <radialGradient id="path-fill">
                  <stop offset="0%" className={styles.pathFillCentre} />
                  <stop offset="60%" className={styles.pathFillMiddle} />
                  <stop offset="100%" className={styles.pathFillEdge} />
                </radialGradient>
              </defs>
              {fieldMap && image && showImage && (
                <image
                  href={fieldMap.url}
                  x={image.x}
                  y={image.y}
                  width={image.width}
                  height={image.height}
                  preserveAspectRatio="none"
                  style={{ pointerEvents: 'none' }}
                />
              )}
              {Array.from({ length: columns * rows }, (_, index) => {
                const x = index % columns;
                const y = Math.floor(index / columns);
                if (image && !onMap(x, y, image)) return null;
                const occupied = siteAt(file, [x, y, level]);
                const tint = undefined;
                const tip = occupied >= 0 ? hexTip(file, [x, y, level], resources) : null;
                return (
                  <polygon
                    key={`${x}-${y}`}
                    points={hexOutline(x, y)}
                    className={hexClass(tint)}
                    data-hex={`${x},${y}`}
                    onPointerEnter={() => setHover([x, y, level])}
                    onPointerLeave={() => setHover((current) => (current && current[0] === x && current[1] === y ? null : current))}
                    onClick={(event) => {
                      if (dragged.current) {
                        dragged.current = false;
                        return;
                      }
                      select([x, y, level], event.ctrlKey || event.metaKey || event.shiftKey);
                    }}
                    onDoubleClick={() => {
                      // Everything revealed with this hex, to change together.
                      const group = tool === 'pick' ? revealedWith(file, [x, y, level]) : [];
                      if (group.length < 2) return;
                      setAt(null);
                      setPicked(group);
                    }}
                  >
                    {tip && <title>{tip}</title>}
                  </polygon>
                );
              })}
              {[false, true].flatMap((eventPass) => Array.from({ length: columns * rows }, (_, index) => {
                const x = index % columns;
                const y = Math.floor(index / columns);
                if (image && !onMap(x, y, image)) return null;
                const occupied = siteAt(file, [x, y, level]);
                const event = occupied >= 0 && file.sites[occupied].kind !== 'path';
                if (event !== eventPass) return null;
                if (event) return <polygon key={`event-${x}-${y}`} points={hexOutline(x, y)} className={styles.eventCell} />;
                const { cx, cy } = hexPixel(x, y);
                return (
                  <image
                    key={`frame-${x}-${y}`}
                    href={gameIconSrc(event ? 'hex-event' : 'hex-grid')}
                    x={cx - FRAME_CENTRE_X}
                    y={cy - FRAME_CENTRE_Y}
                    width={FRAME_WIDTH}
                    height={FRAME_HEIGHT}
                    preserveAspectRatio="none"
                    className={event ? styles.eventFrame : styles.gridFrame}
                  />
                );
              }))}
              {onLevel.flatMap((site) => site.kind === 'path' ? site.hexes : [])
                .map(([x, y]) => <polygon key={`path-${x}-${y}`} points={hexOutline(x, y)} className={styles.pathCell} />)}
              {onLevel.map((site, index) => {
                const icon = siteIcon(site);
                if (!icon || site.kind === 'path') return null;
                const { cx, cy } = hexPixel(site.hex[0], site.hex[1]);
                const ally = allyOf(site);
                const shown = ally === undefined ? undefined : characters.get(ally);
                if (shown?.image_id === undefined) {
                  return (
                    <image
                      key={`sprite-${index}`}
                      href={gameIconSrc(icon)}
                      x={cx - SPRITE_SIZE / 2}
                      y={cy - SPRITE_SIZE / 2}
                      width={SPRITE_SIZE}
                      height={SPRITE_SIZE}
                      className={styles.sprite}
                    />
                  );
                }
                return (
                  <g key={`sprite-${index}`} className={styles.sprite} clipPath={`url(#chara-clip-${index})`}>
                    <clipPath id={`chara-clip-${index}`}>
                      <polygon points={hexOutline(site.hex[0], site.hex[1])} />
                    </clipPath>
                    <image
                      href={characterImageSrc(shown.image_id)}
                      x={cx + CHARA_FACE_X - CHARA_FACE_SIZE / 2}
                      y={cy + CHARA_FACE_Y - CHARA_FACE_SIZE / 2}
                      width={CHARA_FACE_SIZE}
                      height={CHARA_FACE_SIZE}
                    >
                      <title>{shown.name}</title>
                    </image>
                    <image
                      href={gameIconSrc(icon)}
                      x={cx + CHARA_BUBBLE_X - CHARA_BUBBLE_SIZE / 2}
                      y={cy + CHARA_BUBBLE_Y - CHARA_BUBBLE_SIZE / 2}
                      width={CHARA_BUBBLE_SIZE}
                      height={CHARA_BUBBLE_SIZE}
                    />
                  </g>
                );
              })}
              {onLevel.flatMap((site, index) => {
                if (site.kind !== 'cutscene' && site.kind !== 'battle') return [];
                const { cx, cy } = hexPixel(site.hex[0], site.hex[1]);
                const badge = site.revealed_by === null ? 'start' : site.goal ? 'goal' : null;
                if (!badge) return [];
                return [
                  <image
                    key={`${badge}-${index}`}
                    href={gameIconSrc(badge)}
                    x={cx + HEX_HALF_WIDTH - BADGE_INSET - BADGE_SIZE}
                    y={cy - BADGE_SIZE / 2}
                    width={BADGE_SIZE}
                    height={BADGE_SIZE}
                    preserveAspectRatio="xMaxYMid meet"
                    className={styles.sprite}
                  >
                    <title>{badge === 'start' ? 'Start' : 'Goal'}</title>
                  </image>,
                ];
              })}
              {onLevel.flatMap((site, index) => {
                if ((site.kind !== 'cutscene' && site.kind !== 'battle') || !site.torsion) return [];
                // The game draws a Torsion one hex above the site that carries it.
                const { cx, cy } = hexPixel(site.hex[0], site.hex[1] - 1);
                const height = TORSION_WIDTH * TORSION_ASPECT;
                return [
                  <image
                    key={`torsion-${index}`}
                    href={torsionSrc()}
                    x={cx - TORSION_WIDTH / 2}
                    y={cy - height / 2}
                    width={TORSION_WIDTH}
                    height={height}
                    className={styles.torsion}
                  >
                    <title>Torsion</title>
                  </image>,
                ];
              })}
              {[...links.reveals, ...(links.leadsTo ? [links.leadsTo] : [])]
                .filter((hex) => here(hex) && !(at && sameHex(hex, at)))
                .map(([x, y]) => (
                  <polygon key={`reveals-${x}-${y}`} points={hexOutline(x, y)} className={hexClass(styles.outline, styles.reveals)} />
                ))}
              {links.revealer && here(links.revealer) && !(at && sameHex(links.revealer, at)) && (
                <polygon points={hexOutline(links.revealer[0], links.revealer[1])} className={hexClass(styles.outline, styles.revealer)} />
              )}
              {cursor && !(at && sameHex(cursor, at)) && (
                <polygon points={hexOutline(cursor[0], cursor[1])} className={hexClass(styles.outline, styles.cursor)} />
              )}
              {hover && !(at && sameHex(hover, at)) && (
                <polygon points={hexOutline(hover[0], hover[1])} className={hexClass(styles.outline, styles.hover)} />
              )}
              {[...chosen, ...(at ? [at] : [])].map((hex) => {
                const { cx, cy } = hexPixel(hex[0], hex[1]);
                return (
                  <image
                    key={`selected-${hex[0]}-${hex[1]}`}
                    href={gameIconSrc('hex-selected')}
                    x={cx - FRAME_CENTRE_X}
                    y={cy - FRAME_CENTRE_Y}
                    width={FRAME_WIDTH}
                    height={FRAME_HEIGHT}
                    preserveAspectRatio="none"
                    className={styles.eventFrame}
                  />
                );
              })}
            </svg>
          </div>
          {(levels.length > 1 || linking !== null || moving || tool !== 'pick') && (
            <div className={styles.levels}>
              {levels.length > 1 && (
                <div className={styles.levelList} role="group" aria-label="Maps of This Field">
                  {levels.map((entry) => (
                    <button key={entry} type="button" aria-pressed={entry === level} onClick={() => showLevel(entry)}>
                      {fieldMapFor(file.field, entry) && <img src={fieldMapFor(file.field, entry)!.thumb} alt="" />}
                      {mapName(entry)}
                    </button>
                  ))}
                </div>
              )}
              {moving && (
                <p className={styles.linking} role="status">
                  <GameIcon name="sticker-point" size={32} />
                  {moveError || 'Click the empty hex to move it to.'}
                  <Button size="sm" variant="ghost" onClick={() => setMoving(null)}>Cancel</Button>
                </p>
              )}
              {linking !== null && (
                <p className={styles.linking} role="status">
                  <GameIcon name="sticker-point" size={32} />
                  Click the hex these stairs lead to.
                  <Button size="sm" variant="ghost" onClick={() => setLinking(null)}>Cancel</Button>
                </p>
              )}
              {tool !== 'pick' && linking === null && !moving && (
                <p className={styles.linking} role="status">
                  <GameIcon name="sticker-point" size={32} />
                  {tool === 'path' ? 'Click or drag over each empty hex to lay path.' : 'Click or drag over hexes to select them.'}
                  <Button size="sm" variant="ghost" onClick={() => setTool('pick')}>Done</Button>
                </p>
              )}
            </div>
          )}
          <div className={styles.legend}>
            <Button size="sm" aria-expanded={legendOpen} onClick={toggleLegend}>
              {legendOpen ? 'Hide Legend' : 'Show Legend'}
            </Button>
            {legendOpen && (
              <div className={`${styles.legendBody} game-window`} aria-label="Map Legend">
                {LEGEND.map(({ icon, label }) => (
                  <span key={icon}>
                    <GameIcon name={icon} size={20} />
                    {label}
                  </span>
                ))}
                <span><PathHex /> Path</span>
                <span><GameIcon name="start" size={20} /> Start</span>
                <span><GameIcon name="goal" size={20} /> Goal</span>
                <span><img className={styles.legendTorsion} src={torsionSrc()} alt="" width={20} height={20} /> Torsion</span>
              </div>
            )}
          </div>
          <div className={styles.mapControls}>
            {hover && (
              <div className={styles.readout} aria-hidden="true">
                <b>Hex {hover[0]}, {hover[1]}</b> {hoverText(file, hover, resources)}
              </div>
            )}
            {fieldMap && (
              <Tooltip content={showImage ? 'Hide Field Image' : 'Show Field Image'}>
                <IconButton
                  size="sm"
                  label={showImage ? 'Hide Field Image' : 'Show Field Image'}
                  aria-pressed={showImage}
                  icon={<ImageIcon size={16} />}
                  variant={showImage ? 'secondary' : 'ghost'}
                  onClick={() => setShowImage((shown) => !shown)}
                />
              </Tooltip>
            )}
            <Tooltip content="Zoom Out">
              <IconButton size="sm" label="Zoom Out" icon={<ZoomOutIcon size={16} />} onClick={() => zoomBy(1.25)} />
            </Tooltip>
            <Tooltip content="Fit the Field">
              <IconButton size="sm" label="Fit the Field" icon={<FitIcon size={16} />} onClick={() => setCamera(fitCamera(file, level, image, aspect, HUD_HEIGHT / (mapRef.current?.clientHeight || 800)))} />
            </Tooltip>
            <Tooltip content="Zoom In">
              <IconButton size="sm" label="Zoom In" icon={<ZoomInIcon size={16} />} onClick={() => zoomBy(1 / 1.25)} />
            </Tooltip>
          </div>
          <span className="sr-only" role="status">{cursorNote}</span>
        </div>
        {chosen.length > 0 ? (
          <aside ref={inspectorRef} className={`${styles.inspector} game-window`} aria-label="Hex Inspector">
            <SelectionPanel file={file} hexes={chosen} resources={resources} onChange={edit} onClose={closeInspector} />
          </aside>
        ) : at && (
          <aside ref={inspectorRef} className={`${styles.inspector} game-window`} aria-label="Hex Inspector">
            <SitePanel
              file={file}
              at={at}
              resources={resources}
              difficulty={difficulty}
              onDifficultyChange={setDifficulty}
              tab={battleTab}
              onTabChange={setBattleTab}
              onChange={edit}
              onClose={closeInspector}
              onLink={(id) => { setMoving(null); setLinking(id); }}
              onMove={() => { setLinking(null); setMoveError(''); setMoving(at); }}
              onAdd={(kind) => {
                edit(addSite(file, kind, at));
                // Path keeps going: the next empty hexes clicked are path too.
                if (kind === 'path') chooseTool('path');
              }}
              onShow={select}
            />
          </aside>
        )}
      </main>
      {dialogs}
    </div>
  );
}
