import {mountBrowserGame} from "./browser.mjs"
import {runBrowserLoop} from "./browser-loop.mjs"

runBrowserLoop({display:window,page:document,...mountBrowserGame()})
