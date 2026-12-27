export function optimizePost({ title = "", platform = "", caption = "" }) {
  const cleanTitle = title.trim();
  const cleanCaption = caption.trim();
  const topic = cleanTitle || "Este conteudo";

  const hooks = {
    TikTok: `Pare agora: ${topic.toLowerCase()} em 15 segundos`,
    Instagram: `${topic}: o detalhe que quase ninguem percebe`,
    YouTube: `Como fazer ${topic.toLowerCase()} sem perder tempo`
  };
  const hook = hooks[platform] || hooks.Instagram;
  const shortened = cleanCaption
    ? cleanCaption.replace(/\s+/g, " ").slice(0, 220)
    : `Voce sabia que ${topic.toLowerCase()} pode mudar seu resultado?`;

  const hashtags = {
    TikTok: ["#viral", "#conteudodigital", "#dicas", "#aprenda", "#fyp"],
    Instagram: ["#reels", "#conteudo", "#dicas", "#instagrambrasil", "#viral"],
    YouTube: ["#shorts", "#tutorial", "#dicas", "#conteudodigital", "#youtube"]
  };
  const selected = hashtags[platform] || hashtags.Instagram;
  const platformCopy = platform === "YouTube"
    ? "Assista ate o final e envie sua duvida nos comentarios."
    : "Salve para consultar depois e compartilhe com quem precisa ver isto.";

  const captionOptimized = `${hook}\n\n${shortened}\n\n${platformCopy}\n\n${selected.join(" ")}`;
  const script = [
    `0-3s | Gancho: ${hook}`,
    `4-10s | Contexto: mostre por que ${topic.toLowerCase()} importa`,
    `11-20s | Entrega: explique a ideia principal em passos rapidos`,
    `21-25s | Prova: demonstre um exemplo ou resultado`,
    `26-30s | Call-to-action: ${platformCopy}`
  ].join("\n");

  const signals = [cleanTitle.length >= 12, cleanCaption.length >= 30, captionOptimized.length <= 420, selected.length >= 4];
  const viralScore = 52 + signals.filter(Boolean).length * 10 + (platform === "TikTok" ? 8 : platform === "Instagram" ? 5 : 3);

  return {
    hook,
    caption: captionOptimized,
    hashtags: selected,
    script,
    viralScore: Math.min(viralScore, 98),
    variants: [
      { label:"Curiosa", caption:`${hook}\n\n${shortened}\n\n${platformCopy}\n\n${selected.join(" ")}` },
      { label:"Direta", caption:`${topic}: 3 passos simples\n\n${shortened}\n\nComente "QUERO" para receber o proximo. \n\n${selected.join(" ")}` },
      { label:"Provocativa", caption:`Voce ainda faz ${topic.toLowerCase()} assim?\n\n${shortened}\n\nTeste uma forma diferente hoje.\n\n${selected.join(" ")}` }
    ]
  };
}
