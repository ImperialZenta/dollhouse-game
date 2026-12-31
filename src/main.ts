import Phaser from 'phaser';
import itemsJson from './data/items.json';
import { installDressUp } from './doll/dressUpView';
import { closeDollMaker, installDollMaker, openDollMaker } from './doll/maker';
import { attachFameHold } from './fame/devHold';
import { fameEditorRequested, TOP_UP_FAME } from './fame/editor';
import { createFameEditor, type FameEditor } from './fame/editorView';
import { installPutAway } from './furniture/putAwayView';
import { parseTints } from './furniture/tint';
import { installFurnitureTray } from './furniture/trayView';
import upgradesJson from './data/upgrades.json';
import { fameConfig } from './fame/fame';
import { createRadialMenu } from './hud/radialMenu';
import { createFameReadout } from './hud/sideMenu';
import { installNewHouse } from './house/newHouseView';
import { installShop } from './house/shopView';
import { StageScene } from './scenes/StageScene';
import {
  browserSaveStore,
  canonicalSaveText,
  clearSavedProgress,
  createProgressWriter,
  readStoredProgress,
  type SaveRecord,
} from './save/progress';
import { gameSaveWorld } from './save/world';
import type { OutfitBook } from './doll/outfits';
import { mountSaveSignals } from './save/saveView';
import { softwareWebGLAntialias } from './stage/renderer';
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
  pixelArt: false,
  roundPixels: false,
  antialiasGL: softwareWebGLAntialias(),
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
const houseMenu = createRadialMenu();
const fameReadout = createFameReadout();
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
  () => {
    stageScene()?.sitSelected();
  },
);

let houseOpen = false;

installDressUp(houseMenu, () => {
  const outfits = stageScene()?.currentOutfits();
  if (outfits) {
    openDollMaker(outfits);
  }
});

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

const saveStore = browserSaveStore();
const savedProgress = readStoredProgress(saveStore, gameSaveWorld());
const saveSignals = mountSaveSignals();
const saveProgress = createProgressWriter(
  saveStore,
  saveSignals,
  savedProgress ? canonicalSaveText(savedProgress) : undefined,
);

installNewHouse(houseMenu, () => {
  const scene = stageScene();
  if (!scene) {
    return;
  }
  scene.startFreshHouse();
  if (!clearSavedProgress(saveStore)) {
    saveSignals.showBlockedNote();
  }
  saveProgress.forget();
  houseOpen = false;
  openDollMaker();
});

function bindHouse(scene: StageScene, book: OutfitBook, restored: SaveRecord | null): void {
  startSidewaysPlay();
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
  houseOpen = true;
  if (restored) {
    scene.restoreProgress(restored);
    return;
  }
  scene.wearOutfits(book);
}

function whenStageReady(run: (scene: StageScene) => void): void {
  const attach = (scene: StageScene): void => {
    if (scene.sys.isActive()) {
      run(scene);
      return;
    }
    scene.events.once(Phaser.Scenes.Events.CREATE, () => {
      run(scene);
    });
  };
  const scene = stageScene();
  if (scene) {
    attach(scene);
    return;
  }
  game.events.once(Phaser.Core.Events.READY, () => {
    const ready = stageScene();
    if (ready) {
      attach(ready);
    }
  });
}

closeDollMaker();

installDollMaker((book) => {
  const scene = stageScene();
  if (!scene) {
    return;
  }
  if (houseOpen) {
    scene.wearOutfits(book);
    return;
  }
  bindHouse(scene, book, null);
});

if (savedProgress) {
  closeDollMaker();
  startSidewaysPlay();
  whenStageReady((scene) => {
    scene.whenFurnitureReady(() => {
      houseOpen = true;
      bindHouse(scene, savedProgress.doll.outfits, savedProgress);
    });
  });
} else {
  whenStageReady((scene) => {
    scene.whenFurnitureReady(() => {
      openDollMaker();
    });
  });
}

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
