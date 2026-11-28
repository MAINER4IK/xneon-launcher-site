import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bodyPortalLines, desktopProtocolLines, hasDemoAppEntry } from '../check-demo-portals.mjs'
test('detects direct body portal with JSX and parentheses',()=>assert.deepEqual(bodyPortalLines('return createPortal(<div />, (document.body))'),[1]))
test('detects ReactDOM body portal',()=>assert.deepEqual(bodyPortalLines('ReactDOM.createPortal(<div />, document.body)'),[1]))
test('accepts scoped portal and unrelated body access',()=>assert.deepEqual(bodyPortalLines('document.body.style.cursor=""; createPortal(<div />, portalContainer)'),[]))
test('detects desktop avatar protocols in strings and templates',()=>assert.deepEqual(desktopProtocolLines('const a="avatar://head/Steve"\nconst b=`avatar://head/${name}`'),[1,2]))
test('accepts browser avatar URLs and protocol mentions in comments',()=>assert.deepEqual(desktopProtocolLines('// avatar:// is Electron-only\nconst avatar="/api/avatar/Steve"'),[]))
test('requires the demo App inside its portal provider',()=>{
  assert.equal(hasDemoAppEntry('import { App } from "./xn/src/App"; import { LauncherPortalProvider } from "./portal-context"; const Demo = () => <LauncherPortalProvider><App /></LauncherPortalProvider>'),true)
  assert.equal(hasDemoAppEntry('import { App } from "./xn/src/App"; const Demo = () => <App />'),false)
  assert.equal(hasDemoAppEntry('import { Launcher } from "./xn/components/launcher/launcher"; const Demo = () => <Launcher />'),false)
})
