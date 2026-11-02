import {createBrowserAngelaCastRoot} from './browser-angela-cast-root';
import type {NativeActionRate} from './native-basic-attack-action-speed';
export {NATIVE_ANGELA_S2_ROOT_SOURCE,NATIVE_ANGELA_S2_ROOT_PROFILE} from './native-angela-s2-root-profile';
export {advanceBrowserAngelaCastRoot as advanceBrowserAngelaS2Root,requestBrowserAngelaCastRootStop as requestBrowserAngelaS2RootStop,stopBrowserAngelaCastRoot as stopBrowserAngelaS2Root,type BrowserAngelaCastRoot as BrowserAngelaS2Root} from './browser-angela-cast-root';
export const createBrowserAngelaS2Root=(rate:NativeActionRate)=>createBrowserAngelaCastRoot(14220,rate);
