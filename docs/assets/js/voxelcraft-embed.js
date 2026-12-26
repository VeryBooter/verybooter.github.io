// Public Pages never probes a visitor's loopback service without an explicit action.
export function mountVoxelcraft(container, host = location.hostname) {
  const local = ['localhost', '127.0.0.1', '[::1]', '::1'].includes(host);
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  const connect = document.createElement('button');
  connect.textContent = 'Connect to my local game';
  const instructions = document.createElement('p');
  instructions.textContent = 'The Java game runs on your computer, not on GitHub Pages. Start it with npm run voxelcraft. Click its screen to play; WASD move, Space jump, Esc releases the mouse.';
  let screen, timer;
  const start = () => {
    clearTimeout(timer);
    screen?.remove();
    screen = document.createElement('iframe');
    screen.title = 'VoxelCraft — local Java game';
    screen.src = 'http://127.0.0.1:4173';
    screen.allow = 'fullscreen';
    status.textContent = 'Connecting to your local game. Browser permission may be required; an iframe loading does not verify that the game is running.';
    container.prepend(screen);
    connect.textContent = 'Retry local connection';
    timer = setTimeout(() => {
      status.textContent = 'If the game is blank or unavailable, check npm run voxelcraft and open http://127.0.0.1:4173 directly. Public hosting does not include this service.';
    }, 6000);
  };
  status.textContent = local
    ? 'Local development mode: connecting to the Java service on this computer.'
    : 'Public deployment mode: the game is not hosted here. You may explicitly connect to a service running on your own computer.';
  container.append(status, connect, instructions);
  connect.addEventListener('click', start);
  if (local) start();
  return () => { clearTimeout(timer); screen?.remove(); connect.removeEventListener('click', start); };
}
