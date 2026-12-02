import Phaser from 'phaser';
import itemsJson from './data/items.json';
import { installDollMaker } from './doll/maker';
import { attachFameHold } from './fame/devHold';
import { installFurnitureTray } from './furniture/trayView';
import { createFameReadout, createSideMenu } from './hud/sideMenu';
import { StageScene } from './scenes/StageScene';
import { installSidewaysPlay, startSidewaysPlay } from './stage/sidewaysPlay';

function keepPageGesturesOffTheGame(): void {
  const game = document.querySelector('#game');
  if (!game) {
    return;
  }

  const blockIfInsideGame = (event: Event) => {
    const target = event.target;
    if (target instanceof Node && game.contains(target)) {
      event.preventDefault();
    }
  };

  document.addEventListener('touchmove', blockIfInsideGame, { passive: false });
  document.addEventListener('wheel', blockIfInsideGame, { passive: false });
  document.addEventListener('gesturestart', blockIfInsideGame);
  document.addEventListener('gesturechange', blockIfInsideGame);
}

keepPageGesturesOffTheGame();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#d9d3c7',
  banner: false,
  disableContextMenu: true,
  input: {
    activePointers: 2,
  },
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: window.innerWidth,
    height: window.innerHeight,
  },
  scene: [StageScene],
});

installSidewaysPlay(game);
const houseMenu = createSideMenu();
const fameReadout = createFameReadout(houseMenu);
installFurnitureTray(itemsJson, houseMenu, {
  holdCamera(held) {
    const scene = game.scene.getScene('stage');
    if (scene instanceof StageScene) {
      scene.holdCamera(held);
    }
  },
  preview(itemId, clientX, clientY, blocked) {
    const scene = game.scene.getScene('stage');
    if (!(scene instanceof StageScene)) {
      return null;
    }
    return scene.previewPlacement(itemId, clientX, clientY, blocked);
  },
  drop(itemId, clientX, clientY, blocked) {
    const scene = game.scene.getScene('stage');
    if (!(scene instanceof StageScene)) {
      return false;
    }
    return scene.dropPlacement(itemId, clientX, clientY, blocked);
  },
});
installDollMaker((look) => {
  startSidewaysPlay();
  const scene = game.scene.getScene('stage');
  if (scene instanceof StageScene) {
    scene.setFameView((fame) => fameReadout.setFame(fame));
    scene.showHouse(look);
  }
});

if (import.meta.env.DEV) {
  attachFameHold(fameReadout.element, (amount) => {
    const scene = game.scene.getScene('stage');
    if (scene instanceof StageScene) {
      scene.grantFame(amount);
    }
  });
}

if (new URLSearchParams(window.location.search).has('stageHook')) {
  void import('./dev/stageProbe').then(({ installStageProbe }) => {
    installStageProbe(game);
  });
}
