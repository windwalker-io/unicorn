import type { UIBootstrap6 } from '../module/ui-bootstrap6';
import { useUITheme } from '../service';

export async function useUIBootstrap6(install = false, pushToGlobal = false): Promise<UIBootstrap6> {
  const { UIBootstrap6 } = await import('../module/ui-bootstrap6');

  const theme = UIBootstrap6.get();

  if (install) {
    useUITheme(theme);

    if (pushToGlobal) {
      theme.pushBootstrapToGlobal();
    }
  }

  return theme;
}
