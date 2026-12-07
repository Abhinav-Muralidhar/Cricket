/**
 * bowler-ball.ts - Attaches the cricket ball to the bowler's right hand before delivery release.
 */

import type { CharacterController3D } from './character-controller.ts';
import type { GameState } from './types.ts';

export class BowlerBallAttachment {
  private loggedBone = false;

  public update(state: GameState, bowler?: CharacterController3D): void {
    if (state.state !== 'BOWLING' || state.isBallReleased || !bowler) return;
    const handPos = bowler.getBone2DPosition('mixamorig:RightHand') || bowler.getBone2DPosition('RightHand');
    if (!handPos) return;
    if (!this.loggedBone) {
      const bone = bowler.instance.group.getObjectByName('mixamorigRightHand') ||
        bowler.instance.group.getObjectByName('mixamorig:RightHand');
      console.log(`[3D] Attached ball to bowler bone: "${bone?.name ?? 'mixamorig:RightHand'}"`);
      this.loggedBone = true;
    }
    state.ball.x = handPos.x;
    state.ball.y = handPos.y;
    state.ball.active = true;
  }
}
