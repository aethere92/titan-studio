import type { Finishes } from './types'
export type Texture = 'concrete' | 'marble' | 'grain' | 'terrazzo' | 'glaze'
export interface Tile { width: number; height: number; texture: Texture }
export interface FinishSample { id: string; name: string; color: string; tile?: Tile }
type TileRow = [id: string, name: string, color: string, width: number, height: number, texture: Texture]
const porcelain: TileRow[] = [
  ['concept', 'Concept bej mat', '#d2c3ad', 1200, 600, 'concrete'],
  ['linen', 'Beton in', '#dbd6ca', 900, 900, 'concrete'],
  ['cashmere', 'Cașmir', '#c4b8ac', 1200, 1200, 'concrete'],
  ['basalt', 'Bazalt', '#575555', 1200, 1200, 'concrete'],
  ['clay', 'Argilă', '#b4785e', 600, 600, 'concrete'],
  ['travertin', 'Travertin miere', '#dbc09c', 1200, 600, 'grain'],
  ['ivory', 'Travertin fildeș', '#f1e4cc', 1200, 1200, 'grain'],
  ['ash', 'Piatră cenușie', '#a89f95', 1800, 900, 'grain'],
  ['carrara', 'Carrara', '#f6f5f2', 1200, 1200, 'marble'],
  ['verde', 'Marmură verde', '#49675d', 1200, 600, 'marble'],
  ['onyx', 'Onix chihlimbar', '#edccaa', 2400, 1200, 'marble'],
  ['calacatta', 'Calacatta', '#f5efdf', 2400, 1200, 'marble'],
  ['pietra', 'Terrazzo scoică', '#e3d5c7', 800, 800, 'terrazzo'],
  ['pebble', 'Terrazzo fumuriu', '#a6a7a5', 600, 600, 'terrazzo'],
]
const ceramics: TileRow[] = [
  ['nisip', 'Plăci nisip', '#dccdb8', 1200, 600, 'concrete'],
  ['alb', 'Plăci albe', '#f1eeea', 1200, 600, 'concrete'],
  ['gri', 'Plăci gri', '#b9b6b1', 1200, 600, 'concrete'],
  ['verde', 'Plăci salvie', '#a7b09c', 1200, 600, 'concrete'],
  ['ivory-bar', 'Baghete crem', '#f2e7d0', 50, 200, 'glaze'],
  ['olive-bar', 'Baghete măslinii', '#889076', 50, 200, 'glaze'],
  ['ochre-bar', 'Baghete ocru', '#b67445', 50, 200, 'glaze'],
  ['chalk', 'Zellige lapte', '#f5f1eb', 100, 100, 'glaze'],
  ['mint', 'Zellige mentă', '#95b9ac', 100, 100, 'glaze'],
  ['indigo', 'Zellige indigo', '#39536c', 100, 100, 'glaze'],
  ['marsh', 'Metro verde', '#465f54', 300, 100, 'glaze'],
  ['honey', 'Metro caramel', '#c19368', 300, 100, 'glaze'],
  ['cloud', 'Metro alb', '#f7f6f1', 300, 100, 'glaze'],
]
const sample = (prefix: string, [id, name, color, width, height, texture]: TileRow): FinishSample =>
  ({ id: prefix + id, name, color, tile: { width, height, texture } })
export const formatTile = (t: Tile) => `${t.width / 10} × ${t.height / 10} cm`

export interface Floor extends FinishSample { pattern: 'herringbone' | 'planks' | 'tiles' | 'plain'; tint?: string }
export const floors: Floor[] = [
  { id: 'spic', name: 'Parchet spic', color: '#c59a6d', pattern: 'herringbone' },
  { id: 'stejar', name: 'Stejar natur', color: '#d8b98f', pattern: 'planks', tint: '#d8b98f' },
  { id: 'stejar-deschis', name: 'Stejar deschis', color: '#e6d5ba', pattern: 'planks', tint: '#e6d5ba' },
  { id: 'nuc', name: 'Nuc', color: '#8a6147', pattern: 'planks', tint: '#8a6147' },
  { id: 'gri-lemn', name: 'Lemn gri', color: '#b5aea5', pattern: 'planks', tint: '#b5aea5' },
  { id: 'gresie-alba', name: 'Gresie albă', color: '#eceae6', pattern: 'tiles', tint: '#eceae6', tile: { width: 600, height: 600, texture: 'concrete' } },
  { id: 'gresie-gri', name: 'Gresie gri', color: '#bfc0c1', pattern: 'tiles', tint: '#bfc0c1', tile: { width: 600, height: 600, texture: 'concrete' } },
  { id: 'gresie-nisip', name: 'Gresie nisip', color: '#d9cdbb', pattern: 'tiles', tint: '#d9cdbb', tile: { width: 300, height: 300, texture: 'concrete' } },
  { id: 'gresie-antracit', name: 'Gresie antracit', color: '#5a5c60', pattern: 'tiles', tint: '#5a5c60', tile: { width: 600, height: 600, texture: 'concrete' } },
  ...porcelain.map((row): Floor => ({ ...sample('gresie-', row), pattern: 'tiles', tint: row[2] })),
  { id: 'microciment', name: 'Microciment', color: '#c9c6c1', pattern: 'plain', tint: '#c9c6c1' },
]
const colors = [
  ['alb', 'Alb', '#f7f6f3'], ['ivoriu', 'Ivoriu', '#f1eadc'], ['nisip', 'Nisip', '#dccfbd'], ['lut', 'Lut', '#c99f86'],
  ['teracota', 'Teracotă', '#b56b4e'], ['mustar', 'Muștar', '#d2a64c'], ['salvie', 'Salvie', '#a9b49d'], ['padure', 'Verde pădure', '#48604f'],
  ['ceata', 'Albastru ceață', '#b9c9d3'], ['petrol', 'Petrol', '#345a68'], ['bleumarin', 'Bleumarin', '#2f3e5b'], ['lila', 'Lila', '#c5bcd6'],
  ['pruna', 'Prună', '#5d4259'], ['roz', 'Roz pudrat', '#e2c4bd'], ['gri', 'Gri cald', '#bcb7b0'], ['grafit', 'Grafit', '#4a4a4f'],
]
export const paints: FinishSample[] = [
  ...colors.map(([id, name, color]) => ({ id, name, color })),
  ...ceramics.map(row => sample('placi-', row)),
  ...porcelain.map(([id, name, color, w, h, style]) =>
    sample('perete-', [id, name, color, w > 1200 ? h : w, w > 1200 ? w : h, style])),
]
export const floorById = (id: string) => floors.find((f) => f.id === id) ?? floors[0]
export const paintById = (id: string) => paints.find((f) => f.id === id) ?? paints[0]
export const defaultFinishes = (): Finishes => ({
  living: { floor: 'spic', walls: 'alb' }, dormitor: { floor: 'spic', walls: 'alb' },
  bucatarie: { floor: 'gresie-nisip', walls: 'alb' }, baie: { floor: 'gresie-gri', walls: 'alb' },
  hol: { floor: 'gresie-nisip', walls: 'alb' }, degajament: { floor: 'spic', walls: 'alb' },
  debara1: { floor: 'gresie-nisip', walls: 'alb' }, debara2: { floor: 'gresie-nisip', walls: 'alb' },
  balcon: { floor: 'gresie-gri', walls: 'alb' },
})
