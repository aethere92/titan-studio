import type { Finishes } from './types'
export interface Floor { id: string; name: string; color: string; pattern: 'herringbone' | 'planks' | 'tiles' | 'plain'; tint?: string; tile?: number }
export const floors: Floor[] = [
  { id: 'spic', name: 'Parchet spic', color: '#c59a6d', pattern: 'herringbone' },
  { id: 'stejar', name: 'Stejar natur', color: '#d8b98f', pattern: 'planks', tint: '#d8b98f' },
  { id: 'stejar-deschis', name: 'Stejar deschis', color: '#e6d5ba', pattern: 'planks', tint: '#e6d5ba' },
  { id: 'nuc', name: 'Nuc', color: '#8a6147', pattern: 'planks', tint: '#8a6147' },
  { id: 'gri-lemn', name: 'Lemn gri', color: '#b5aea5', pattern: 'planks', tint: '#b5aea5' },
  { id: 'gresie-alba', name: 'Gresie albă', color: '#eceae6', pattern: 'tiles', tint: '#eceae6', tile: 600 },
  { id: 'gresie-gri', name: 'Gresie gri', color: '#bfc0c1', pattern: 'tiles', tint: '#bfc0c1', tile: 600 },
  { id: 'gresie-nisip', name: 'Gresie nisip', color: '#d9cdbb', pattern: 'tiles', tint: '#d9cdbb', tile: 300 },
  { id: 'gresie-antracit', name: 'Gresie antracit', color: '#5a5c60', pattern: 'tiles', tint: '#5a5c60', tile: 600 },
  { id: 'microciment', name: 'Microciment', color: '#c9c6c1', pattern: 'plain', tint: '#c9c6c1' },
]
export const paints = [
  ['alb', 'Alb', '#f7f6f3'], ['ivoriu', 'Ivoriu', '#f1eadc'], ['nisip', 'Nisip', '#dccfbd'], ['lut', 'Lut', '#c99f86'],
  ['teracota', 'Teracotă', '#b56b4e'], ['mustar', 'Muștar', '#d2a64c'], ['salvie', 'Salvie', '#a9b49d'], ['padure', 'Verde pădure', '#48604f'],
  ['ceata', 'Albastru ceață', '#b9c9d3'], ['petrol', 'Petrol', '#345a68'], ['bleumarin', 'Bleumarin', '#2f3e5b'], ['lila', 'Lila', '#c5bcd6'],
  ['pruna', 'Prună', '#5d4259'], ['roz', 'Roz pudrat', '#e2c4bd'], ['gri', 'Gri cald', '#bcb7b0'], ['grafit', 'Grafit', '#4a4a4f'],
].map(([id, name, color]) => ({ id, name, color, tile: false })).concat([['placi-nisip', 'Plăci nisip 60 × 120', '#dccdb8'], ['placi-alb', 'Plăci albe 60 × 120', '#f1eeea'], ['placi-gri', 'Plăci gri 60 × 120', '#b9b6b1'], ['placi-verde', 'Plăci salvie 60 × 120', '#a7b09c']].map(([id, name, color]) => ({ id, name, color, tile: true })))
export const floorById = (id: string) => floors.find((f) => f.id === id) ?? floors[0]
export const paintById = (id: string) => paints.find((f) => f.id === id) ?? paints[0]
export const defaultFinishes = (): Finishes => ({
  living: { floor: 'spic', walls: 'alb' }, dormitor: { floor: 'spic', walls: 'alb' },
  bucatarie: { floor: 'gresie-nisip', walls: 'alb' }, baie: { floor: 'gresie-gri', walls: 'alb' },
  hol: { floor: 'gresie-nisip', walls: 'alb' }, degajament: { floor: 'spic', walls: 'alb' },
  debara1: { floor: 'gresie-nisip', walls: 'alb' }, debara2: { floor: 'gresie-nisip', walls: 'alb' },
  balcon: { floor: 'gresie-gri', walls: 'alb' },
})
