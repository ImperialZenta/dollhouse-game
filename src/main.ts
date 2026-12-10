import Phaser from 'phaser';
import itemsJson from './data/items.json';
import { installDollMaker } from './doll/maker';
import { attachFameHold } from './fame/devHold';
import { fameEditorRequested, TOP_UP_FAME } from './fame/editor';
import { createFameEditor, type FameEditor } from './fame/editorView';
import { installPutAway } from './furniture/putAwayView';
import { parseTints } from './furniture/tint';
import { installFurnitureTray } from './furniture/trayView';
import upgradesJson from './data/upgrades.json';
import { fameConfig } from './fame/fame';
import { createFameReadout, createSideMenu } from './hud/sideMenu';
import { installShop } from './house/shopView';
import { StageScene } from './scenes/StageScene';
import { browserSaveStore, createProgressWriter } from './save/progress';
import { mountSaveSignals } from './save/saveView';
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
const fameEditor: FameEditor | null = fameEditorRequested(window.location.search)
  ? createFameEditor(document.body, {
      setFame(amount) {
        stageScene()?.setWalletFame(amount);
      },
      topUp() {
        stageScene()?.grantFame(TOP_UP_FAME);
      },
    })
  : null;

function stageScene(): StageScene | null {
  const scene = game.scene.getScene('stage');
  return scene instanceof StageScene ? scene : null;
}

let onArmedPiece: ((itemId: string | null) => void) | null = null;

const putAway = installPutAway(
  () => {
    stageScene()?.putSelectedAway();
  },
  {
    tints: parseTints(itemsJson),
    onTint(colour) {
      stageScene()?.tintSelected(colour);
    },
  },
);

installFurnitureTray(itemsJson, houseMenu, {
  arm(itemId) {
    stageScene()?.armPiece(itemId);
  },
  clear() {
    stageScene()?.clearPiece();
  },
  watch(listener) {
    onArmedPiece = listener;
    stageScene()?.watchPiece(listener);
  },
});

const shop = installShop(upgradesJson, fameConfig.readingNookCost, houseMenu, {
  buy(upgradeId) {
    return stageScene()?.buyRoom(upgradeId) ?? false;
  },
});

const saveProgress = createProgressWriter(browserSaveStore(), mountSaveSignals());

installDollMaker((look) => {
  startSidewaysPlay();
  const scene = stageScene();
  if (scene) {
    scene.watchProgress(saveProgress);
    scene.attachPutAway(putAway);
    if (onArmedPiece) {
      scene.watchPiece(onArmedPiece);
    }
    scene.setFameView((fame) => {
      fameReadout.setFame(fame);
      shop.setFame(fame);
    });
    scene.setOwnedView((ids) => shop.setOwned(ids));
    if (fameEditor) {
      scene.setWalletView((fame) => fameEditor.setFame(fame));
    }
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
