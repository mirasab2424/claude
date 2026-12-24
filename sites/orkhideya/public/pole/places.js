// Места: где стоит поле. Порядок менять нельзя: в ссылках лежат номера. Новое — в конец. Без three, чтобы читалось и в node.
// time — свет, в котором место красивее всего; pitch — наклон камеры; haze — как быстро тает даль; blade — трава [высота, видно ли].
// deep — во сколько раз буквы вытянуты вдаль, чтобы читались с низкой камеры (как разметка на дороге); flare — насколько дальний край шире ближнего, чтобы буквы не заваливались к горизонту.
// root/tip — тёмный и светлый тон земли, aur — сила сияния, warm — горят ли окна и фонари.
export const PLACES = {
  meadow: { time: 'dawn', pitch: 1.2, deep: 1.12, flare: 0, haze: 60, blade: [1, 1] },
  north: { time: 'night', pitch: 0.4, deep: 2.1, flare: 0.1, haze: 150, blade: [0, 0], look: {
    dawn: { top: '#5673b4', low: '#ffc8b4', fog: '#dfc3cc', root: '#8398cb', tip: '#fbe3e4', sun: '#ffcfa6', dir: [-0.55, 0.3, -0.7], amb: 0.78, glow: 0, aur: 0.25, warm: 0.7 },
    day: { top: '#3f83c8', low: '#d8ecfb', fog: '#d6e6f3', root: '#8fb0d9', tip: '#edf3fa', sun: '#fff3dc', dir: [0.5, 0.5, 0.2], amb: 0.76, glow: 0, aur: 0, warm: 0 },
    night: { top: '#040a20', low: '#143350', fog: '#15304a', root: '#1c3358', tip: '#86a6cf', sun: '#b7d6ee', dir: [0.4, 0.6, -0.4], amb: 0.56, glow: 0.3, aur: 1, warm: 1, fly: '#dff4ff' } } },
  park: { time: 'dawn', pitch: 0.4, deep: 2.1, flare: 0.1, haze: 85, blade: [0.42, 1], look: {
    dawn: { top: '#7396c4', low: '#ffe2b4', fog: '#f3dcb8', root: '#1d3b1d', tip: '#6c913c', sun: '#ffd79c', dir: [-0.6, 0.38, -0.55], amb: 0.68, glow: 0, warm: 0.6 },
    day: { top: '#4a8fd0', low: '#d9ecf8', fog: '#cfe2e6', root: '#1b431c', tip: '#679c3a', sun: '#fff8e2', dir: [0.45, 0.75, 0.3], amb: 0.7, glow: 0, warm: 0 },
    night: { top: '#070f2a', low: '#2b3c66', fog: '#1b2a48', root: '#0a1c1a', tip: '#285542', sun: '#b9c8ff', dir: [0.5, 0.6, -0.5], amb: 0.52, glow: 0.34, warm: 1, fly: '#ffe2a0' } } },
  city: { time: 'night', pitch: 0.4, deep: 2.1, flare: 0.1, haze: 170, blade: [0, 0], look: {
    dawn: { top: '#34488c', low: '#ff9d74', fog: '#d9917f', root: '#29262f', tip: '#6a5f69', sun: '#ffb585', dir: [-0.5, 0.3, -0.7], amb: 0.68, glow: 0.05, warm: 0.75 },
    day: { top: '#3a82c9', low: '#cde4f5', fog: '#c2d6e4', root: '#5d636c', tip: '#a4a8ae', sun: '#fff6e4', dir: [0.5, 0.7, 0.4], amb: 0.72, glow: 0, warm: 0 },
    night: { top: '#060820', low: '#4b2f66', fog: '#2c2148', root: '#0b0d17', tip: '#262a3d', sun: '#c9ccff', dir: [0.4, 0.7, 0.3], amb: 0.56, glow: 0.36, warm: 1, fly: '#ffd9a0' } } },
  mountain: { time: 'dawn', pitch: 0.4, deep: 2.1, flare: 0.1, haze: 300, blade: [0.6, 1], look: {
    dawn: { top: '#3d5fa6', low: '#ffd0ac', fog: '#dcb6b4', root: '#23361f', tip: '#7f8f48', sun: '#ffb27e', dir: [-0.75, 0.36, 0.3], amb: 0.78, glow: 0, warm: 0.6 },
    day: { top: '#2f7ac8', low: '#cbe4f6', fog: '#bfd6e6', root: '#1f431d', tip: '#7ba141', sun: '#fff7e2', dir: [0.55, 0.65, 0.3], amb: 0.68, glow: 0, warm: 0 },
    night: { top: '#050b24', low: '#2a3f6c', fog: '#1c2c4c', root: '#0a1a1d', tip: '#2c5a50', sun: '#b9ccff', dir: [0.5, 0.55, 0.35], amb: 0.52, glow: 0.34, warm: 1, fly: '#ffe2a0' } } },
};
export const PLACE = Object.keys(PLACES);
