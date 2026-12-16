export type ConfirmOptions = {
  title: string;
  message?: string;
  /* Texto do botão que confirma (padrão: "Confirmar"). */
  confirmLabel?: string;
  /* Algo que não volta (apagar, excluir): botão vermelho. Padrão: true. */
  danger?: boolean;
};

export type ConfirmRequest = ConfirmOptions & { resolve: (confirmed: boolean) => void };

let show: ((request: ConfirmRequest) => void) | null = null;

/* A ConfirmHost (layout raiz) se registra aqui para mostrar os pedidos. */
export function registerConfirmHost(handler: typeof show) {
  show = handler;

  return () => {
    if (show === handler) show = null;
  };
}

/*
 * No lugar do confirm() do navegador: abre a janela de confirmação do app
 * e responde true (confirmou) ou false (cancelou, Esc, X, clique fora).
 * Serve em qualquer código do navegador, não só em componentes. Sem a
 * ConfirmHost na página, cai no confirm() nativo.
 */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    if (show) show({ ...options, resolve });
    else resolve(window.confirm([options.title, options.message].filter(Boolean).join("\n\n")));
  });
}
