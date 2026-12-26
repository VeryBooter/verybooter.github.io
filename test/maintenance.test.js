import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { mountVoxelcraft } from '../docs/assets/js/voxelcraft-embed.js';
import { createRoomWalk } from '../docs/assets/js/room-walk.js';
import { projects } from '../docs/assets/js/catalogue.js';
function fixture() {
  const dom = new JSDOM('<canvas></canvas><button>Menu</button><section></section>', {pretendToBeVisual:true});
  globalThis.window=dom.window; globalThis.document=dom.window.document;
  return dom;
}
test('public game requires consent; local mode embeds and disposal unloads it', () => {
  const dom=fixture(), container=document.querySelector('section');
  let dispose=mountVoxelcraft(container, 'verybooter.github.io');
  assert.equal(container.querySelector('iframe'), null);
  assert.match(container.textContent,/Public deployment mode/);
  container.querySelector('button').click();
  assert.equal(container.querySelector('iframe').src,'http://127.0.0.1:4173/');
  dispose(); assert.equal(container.querySelector('iframe'),null);
  container.replaceChildren();
  dispose=mountVoxelcraft(container,'localhost');
  assert.ok(container.querySelector('iframe')); dispose(); dom.window.close();
});
test('walking does not consume navigation keys while a menu button has focus', () => {
  const dom=fixture(), canvas=document.querySelector('canvas');
  const walk=createRoomWalk(canvas,()=>true);
  const key=()=>new window.KeyboardEvent('keydown',{code:'ArrowDown',cancelable:true});
  document.querySelector('button').focus();
  let event=key(); window.dispatchEvent(event); walk.update(.05);
  assert.equal(event.defaultPrevented,false); assert.equal(walk.position.z,7);
  canvas.focus(); event=key(); window.dispatchEvent(event); walk.update(.05);
  assert.equal(event.defaultPrevented,true); assert.ok(walk.position.z>7);
  walk.dispose(); dom.window.close();
});
test('every project has explicit unverified fields rather than invented results', () => {
  for(const project of projects){
    assert.equal(project.dossier.verification,'awaiting-owner-review');
    for(const key of ['goal','role','implementation','results','status']) assert.equal(project.dossier[key],null);
  }
});
