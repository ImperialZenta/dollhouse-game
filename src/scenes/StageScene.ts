import Phaser from 'phaser';

const STAGE_COLOUR = 0xc8c0b2;
const TITLE = 'Dollhouse';

export class StageScene extends Phaser.Scene {
  private frame?: Phaser.GameObjects.Rectangle;
  private title?: Phaser.GameObjects.Text;

  constructor() {
    super('stage');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#d9d3c7');
    this.frame = this.add.rectangle(0, 0, 10, 10, STAGE_COLOUR);
    this.title = this.add
      .text(0, 0, TITLE, {
        fontFamily: 'Georgia, "Palatino Linotype", serif',
        color: '#3f3a34',
      })
      .setOrigin(0.5);
    this.layout();
    this.scale.on('resize', this.layout);
  }

  private layout = (): void => {
    if (!this.frame || !this.title) {
      return;
    }

    const width = this.scale.width;
    const height = this.scale.height;
    const margin = Math.round(Math.min(width, height) * 0.08);

    this.frame.setPosition(width / 2, height / 2);
    this.frame.setSize(Math.max(width - margin * 2, 0), Math.max(height - margin * 2, 0));
    this.title.setFontSize(Math.round(Math.min(width, height) * 0.08));
    this.title.setPosition(width / 2, height / 2);
  };
}
