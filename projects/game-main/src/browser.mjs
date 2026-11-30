import {createGame,createSettings} from "../../game-mechanics/src/api.mjs"
import {mountGameUI} from "../../game-ui/src/api.mjs"
import {browserCheckpoint,createRuntime} from "./api.mjs"
import {createShopAudio} from "./shop-audio.mjs"

export function mountBrowserGame(){
  let ui, startupNotice
  const sound=createShopAudio({storage:localStorage,base:"projects/game-main/src/audio"})
  const runtime=createRuntime(createGame(createSettings(),Math.random,{freeOpening:document.documentElement.dataset.freeOpening==="true"}),{
    sound,
    ...browserCheckpoint(localStorage,document.documentElement.dataset.freeOpening==="true"),
    now:()=>performance.now(),
    onNotice(message){if(ui)ui.notify(message);else startupNotice=message}
  })
  ui=mountGameUI(runtime.game)
  if(startupNotice)ui.notify(startupNotice)
  return {
    tick(time){if(runtime.tick(time))ui.renderFrame()},
    setVisible(visible){
      sound.setVisible(visible)
      if(!visible)ui.pauseForBackground()
    },
    dispose(){ui.dispose();runtime.dispose();sound.dispose()}
  }
}
