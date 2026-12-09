// Loads a team GLB and returns a cheap clone (geometry + materials shared).
import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { resolveAsset } from '../config/assetUrl.js';
import { buildFixture, isProcedural, procName } from './fixtures.js';
import { dress } from './dressing.js';
import { withFinishes } from './textures.js';

function ghostify(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = false;
    o.receiveShadow = false;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const clones = mats.map((m) => { const c = m.clone(); c.transparent = true; c.opacity = 0.6; c.depthWrite = false; return c; });
    o.material = Array.isArray(o.material) ? clones : clones[0];
    o.raycast = () => null;
  });
  return root;
}

/** Placeholder room basics built in code (see fixtures.js). */
function ProcModel({ file, ghost, itemId, ...props }) {
  const obj = useMemo(() => {
    const root = withFinishes(itemId, buildFixture(procName(file)));
    return ghost ? ghostify(root) : root;
  }, [file, ghost, itemId]);
  return <primitive object={obj} {...props} />;
}

export function useModel(file, { ghost = false, shadows = true, itemId = null } = {}) {
  const { scene } = useGLTF(resolveAsset(file));
  return useMemo(() => {
    const root = withFinishes(itemId, scene.clone(true));
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = shadows && !ghost;
      o.receiveShadow = shadows && !ghost;
      if (ghost) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        const clones = mats.map((m) => {
          const c = m.clone();
          c.transparent = true;
          c.opacity = 0.6;
          c.depthWrite = false;
          return c;
        });
        o.material = Array.isArray(o.material) ? clones : clones[0];
        o.raycast = () => null;
      }
    });
    return root;
  }, [scene, ghost, shadows, itemId]);
}

function GLBModel({ file, ghost, itemId, ...props }) {
  const model = useModel(file, { ghost, itemId });
  // code-side extras on some team models (e.g. the bed's throw and quilting)
  const obj = useMemo(() => (itemId ? dress(itemId, model, ghost) : model), [model, itemId, ghost]);
  return <primitive object={obj} {...props} />;
}

/** A team GLB, or a placeholder built in code when `file` is "proc:<name>". */
export function Model({ file, ...props }) {
  return isProcedural(file) ? <ProcModel file={file} {...props} /> : <GLBModel file={file} {...props} />;
}

export const preload = (files) => files.filter((f) => !isProcedural(f)).forEach((f) => useGLTF.preload(resolveAsset(f)));
