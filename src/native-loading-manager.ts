import {DefaultLoadingManager} from 'three';
import {deploymentAssetUrl,normalizeDeploymentBase} from './deployment-urls';

// Three's loaders need the same Pages URL projection as fetch/DOM. Keep its
// initialization in the lazy 3D path so hero selection never imports Three.
const base = normalizeDeploymentBase(import.meta.env.BASE_URL);
if (base !== '/') DefaultLoadingManager.setURLModifier(url=>deploymentAssetUrl(url,base,location.origin));
