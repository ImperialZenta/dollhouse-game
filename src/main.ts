import Phaser from 'phaser';
import { installDollMaker } from './doll/maker';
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
installDollMaker((colours) => {
  startSidewaysPlay();
  const scene = game.scene.getScene('stage');
  if (scene instanceof StageScene) {
    scene.showHouse(colours);
  }
});

if (new URLSearchParams(window.location.search).has('stageHook')) {
  void import('./dev/stageProbe').then(({ installStageProbe }) => {
    installStageProbe(game);
  });
}
