// Shared measurements, in metres. The front of the tower shaft is at z = 0 and the
// tower goes back towards negative z. The street runs along positive z.

export const FLOOR = 3.8; // height of one storey
export const PITCH = 2.4; // distance between window centres
export const CORNER = 4.2; // from the left corner of a front to the window the camera uses
export const WINDOW = { w: 1.6, h: 2.4, sill: 0.62 };

const LOBBY_HEIGHT = 8;
export const level = (n) => LOBBY_HEIGHT + (n - 2) * FLOOR;

export const TOWER = { half: 15, front: 0, back: -26, top: level(40) };
export const PODIUM = { half: 22, front: 3, back: -30, top: level(6) };

// Inside of a corner room, measured from the window the camera comes through.
export const ROOM = { half: 3.72, front: -0.45, back: -7.7, floor: 0.1, height: 3.2 };

const upstairs = (number) => ({ number, x: -TOWER.half + CORNER, y: level(number), z: TOWER.front, window: WINDOW, height: ROOM.height });
export const ROOMS = {
  about: upstairs(36),
  favourites: upstairs(27),
  workshop: upstairs(18),
  now: upstairs(9),
  lobby: { number: 'L', x: -PODIUM.half + CORNER, y: 0.1, z: PODIUM.front, window: { w: 1.6, h: 5.4, sill: 0.7 }, height: 6.9 },
  basement: { number: 'B', x: 0, y: -60, z: 0, window: WINDOW, height: 4.6 },
};
export const ROOM_IDS = Object.keys(ROOMS);

// Camera stops, in scroll order. Rooms are framed from just inside their window.
// `spot` is where Spinel waits, measured like the room itself.
export const STOPS = [
  { id: 'arrive', label: '', pos: [-50, 80, 188], look: [2, 131, -10], fov: 45, tallFov: 62, spot: [-47.2, 80.1, 179.4] },
  { id: 'roof', label: 'R', look: [-0.8, TOWER.top + 4.7, -5], fit: [16, 9.4], tall: [15.6, 9], fov: 40, pitch: 5, yaw: -9, spot: [3.6, TOWER.top + 2.6, -0.2], size: 1.9, below: true },
  { id: 'about', label: '36', room: 'about', spot: [-0.12, 1.32, -5.7] },
  { id: 'favourites', label: '27', room: 'favourites', spot: [-0.62, 1.12, -5.0] },
  { id: 'workshop', label: '18', room: 'workshop', spot: [-0.75, 1.3, -5.3] },
  { id: 'now', label: '9', room: 'now', spot: [0.16, 1.28, -5.5] },
  { id: 'lobby', label: 'L', room: 'lobby', spot: [-0.6, 1.4, -5.0] },
];

// The basement is not on the route. You have to find it.
export const CELLAR = { id: 'basement', room: 'basement', pos: [0.3, 1.75, -0.6], look: [-0.25, 1.25, -5.5], spot: [-0.45, 0.72, -4.7] };
