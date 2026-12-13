import { test as base } from '@playwright/test';

export { expect } from '@playwright/test';

/**
 * Playwright's `test`, with every page's audio silenced: the playback tests really play the piano, and not every
 * browser can be muted from the outside. Anything connected to the speakers goes through a gain of zero instead.
 */
export const test = base.extend({
  context: async ({ context }, use) => {
    await context.addInitScript(() => {
      const connect = AudioNode.prototype.connect;
      const silencers = new WeakMap<BaseAudioContext, GainNode>();
      AudioNode.prototype.connect = function(this: AudioNode, destination: AudioNode | AudioParam, ...rest: number[]) {
        if(!(destination instanceof AudioDestinationNode)) {
          return connect.call(this, destination, ...rest);
        }
        let silencer = silencers.get(destination.context);
        if(!silencer) {
          silencer = destination.context.createGain();
          silencer.gain.value = 0;
          connect.call(silencer, destination);
          silencers.set(destination.context, silencer);
        }
        connect.call(this, silencer, ...rest);
        return destination;
      } as typeof connect;
    });
    await use(context);
  },
});
