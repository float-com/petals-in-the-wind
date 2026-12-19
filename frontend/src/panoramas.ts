import type { BackgroundId } from './api'

export const newRooms = ['bamboo', 'harbor', 'snow_lodge'] as const
export type Panorama = typeof newRooms[number]
export const isPanorama = (scene: BackgroundId): scene is Panorama => newRooms.some(key => scene === key)
export const cottageImage = (scene: BackgroundId) => '/art/cottage/' + scene + (isPanorama(scene) ? '.svg' : '.webp')

// Source coordinates are shared by the static joinery, animated canvas and camera.
export const panoramas = {
  bamboo: {
    glass: 'M358 317A478 209 0 1 0 1314 317A478 209 0 1 0 358 317Z M222 171H316V495H222Z M1356 171H1450V495H1356Z',
    columns: [269, 1403], rows: [] as number[], edge: 5, rail: 0,
    sky: { x: 967, y: 209, r: 35, top: 108, horizon: 392 },
    lamps: [[136, 263, 95], [1536, 263, 95]], split: 602,
  },
  harbor: {
    glass: 'M241 194Q345 204 386 137H1286Q1327 204 1431 194V456Q1358 453 1338 507H334Q314 453 241 456Z',
    columns: [400, 1272], rows: [] as number[], edge: 10, rail: 0,
    sky: { x: 725, y: 230, r: 36, top: 137, horizon: 324 },
    lamps: [[174, 269, 106], [1498, 269, 106], [862, 372, 58]], split: 602,
  },
  snow_lodge: {
    glass: 'M172 225L686 65L1200 225V539H172Z',
    columns: [403, 686, 969], rows: [239], edge: 12, rail: 10,
    sky: { x: 836, y: 181, r: 28, top: 65, horizon: 348 },
    lamps: [[1413, 501, 159], [108, 310, 88]], split: 602,
  },
}
