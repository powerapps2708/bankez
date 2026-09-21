import type { WonderRankBridge } from '../bridge/wonderrankBridge';
import type { IslandProgress } from './IslandProgress';

export class CoinWallet {
  private readonly el: HTMLElement | null;
  private readonly toast: HTMLElement | null;

  constructor(
    private readonly progress: IslandProgress,
    private readonly bridge: WonderRankBridge,
  ) {
    this.el = document.getElementById('coin-balance');
    this.toast = document.getElementById('reward-toast');
    const boot = bridge.getBootstrap().coins;
    if (typeof boot === 'number' && boot > progress.coins) {
      progress.addCoins(boot - progress.coins);
    }
    this.refresh();
  }

  refresh() {
    if (this.el) this.el.textContent = String(this.progress.coins);
  }

  award(amount: number, title: string) {
    this.progress.addCoins(amount);
    this.refresh();
    this.bridge.event('island.coins', { coins: this.progress.coins, delta: amount });
    this.showToast(`${title}\n+${amount} Coins`);
  }

  private showToast(text: string) {
    if (!this.toast) return;
    this.toast.textContent = text;
    this.toast.classList.add('show');
    window.setTimeout(() => this.toast?.classList.remove('show'), 2800);
  }
}
