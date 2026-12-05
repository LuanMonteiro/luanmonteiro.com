export const ptBR = {
  confirmation: {
    subject: "Confirme sua inscrição",
    text(confirmUrl: string, unsubscribeUrl: string): string {
      return [
        "Para confirmar a inscrição, abra o endereço abaixo e use o botão da página:",
        "",
        confirmUrl,
        "",
        "Se você não pediu esta inscrição, ignore este e-mail.",
        "",
        `Para deixar de receber mensagens: ${unsubscribeUrl}`,
      ].join("\n");
    },
    html(confirmUrl: string, unsubscribeUrl: string): string {
      return [
        "<p>Para confirmar a inscrição, abra o endereço abaixo e use o botão da página.</p>",
        `<p><a href="${confirmUrl}">Confirmar inscrição</a></p>`,
        "<p>Se você não pediu esta inscrição, ignore este e-mail.</p>",
        `<p>Para deixar de receber mensagens, <a href="${unsubscribeUrl}">descadastre-se</a>.</p>`,
      ].join("\n");
    },
  },
  editionFooter: {
    text(unsubscribeUrl: string): string {
      return `\n\nPara deixar de receber estes e-mails: ${unsubscribeUrl}`;
    },
    html(unsubscribeUrl: string): string {
      return `<p>Para deixar de receber estes e-mails, <a href="${unsubscribeUrl}">descadastre-se</a>.</p>`;
    },
  },
};
