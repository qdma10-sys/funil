'use strict';
// Mensagens padrão do funil DMA10 Fit.
// Todas são editáveis no painel admin (Configurações / Respostas rápidas)
// e ficam salvas no banco. Variáveis disponíveis: {{nome}}, {{site}}, {{checkout}}, {{empresa}}

const MESSAGES = {
  boasVindas:
    'Olá{{nomeVirgula}}! 👋 Seja bem-vindo(a) ao *{{empresa}}* — a plataforma de gestão feita para personal trainers.\n\n' +
    'Aqui você organiza alunos, treinos, acompanhamento e pagamentos em um só lugar, com treinos gerados com inteligência artificial.\n\n' +
    'Como posso te ajudar?',
  menuTexto: 'Escolha uma opção abaixo 👇 (ou digite *menu* a qualquer momento para voltar aqui)',
  qualificacaoAlunos:
    'Perfeito! Pra te mostrar o caminho certo, me conta: *quantos alunos você atende hoje?*\n\n' +
    'Pode responder com o número, ex.: 10, 25, 40...',
  qualificacaoControle:
    'Entendi! E hoje, como você controla seus alunos, treinos e pagamentos?',
  apresentacao:
    'É exatamente aí que o *{{empresa}}* entra. 💪\n\n' +
    'Em um só lugar você tem:\n' +
    '✅ Cadastro e gerenciamento de alunos\n' +
    '✅ Criação e organização de treinos\n' +
    '✅ Treinos gerados com *inteligência artificial*\n' +
    '✅ Acompanhamento dos alunos\n' +
    '✅ Agenda\n' +
    '✅ Gestão de pagamentos e planos — a mensalidade dos seus alunos cobrada via *Pix* dentro da plataforma\n\n' +
    'Nada de planilha, bloco de notas e cobrança no boca a boca: sua gestão profissional em um só lugar.',
  planos:
    'Estes são os planos do *{{empresa}}* (valores mensais):\n\n' +
    '🥉 *Bronze* — R$ 49/mês\n' +
    '🥈 *Prata* — de R$ 99 por *R$ 79/mês*\n' +
    '🥇 *Ouro* — de R$ 199 por *R$ 149/mês*\n' +
    '💎 *Diamante* — R$ 399/mês\n\n' +
    'Os detalhes de cada plano estão no checkout oficial:\n{{checkout}}\n\n' +
    'Quer que eu te ajude a escolher ou prefere já garantir o seu?',
  checkout:
    'Ótima escolha! 🚀\n\n' +
    'Para assinar, é só acessar o checkout oficial:\n{{checkout}}\n\n' +
    'Lá você escolhe o plano e entra com sua conta (Google ou e-mail e senha) para vincular a assinatura ao seu perfil de personal.\n\n' +
    'Se travar em qualquer etapa, me chama aqui que eu te ajudo. 👍',
  objecaoCaro:
    'Entendo, faz sentido olhar o investimento com calma. 🙂\n\n' +
    'Pensa assim: o plano de entrada custa *R$ 49/mês* — menos do que uma única mensalidade de aluno. ' +
    'Em troca, você tira da cabeça a planilha, o bloco de notas e a cobrança no boca a boca, e passa a cobrar seus alunos via Pix dentro da plataforma.\n\n' +
    'Quer ver os planos de novo ou prefere falar com um atendente?',
  objecaoPensar:
    'Sem problema, pensa com calma! 🙂\n\n' +
    'Só deixo o link aqui pra quando decidir:\n{{checkout}}\n\n' +
    'Se surgir qualquer dúvida, é só chamar aqui. Quer que eu te lembre daqui a alguns dias?',
  objecaoPix:
    'Boa pergunta! Dentro do *{{empresa}}*, você cobra a *mensalidade dos seus alunos via Pix* direto pela plataforma. 💸\n\n' +
    'Já as formas de pagamento da *sua assinatura* aparecem na etapa seguinte do checkout, depois do login:\n{{checkout}}\n\n' +
    'Se na hora de pagar não aparecer a opção que você procura, me chama aqui que a gente resolve.',
  travadoLogin:
    'Sem problema, vamos destravar isso juntos. 🔓\n\n' +
    'O checkout pede login (Google ou e-mail e senha) antes do pagamento, para vincular a assinatura ao seu perfil.\n\n' +
    'Você consegue me mandar um *print da tela onde travou*? Assim eu vejo exatamente onde parou e te ajudo — ou já te passo para um atendente humano, se preferir.',
  jaCliente:
    'Que bom te ver por aqui! 🙌\n\n' +
    'Para entrar na sua conta, acesse:\n{{site}}\n\n' +
    'Precisa de ajuda com alguma coisa específica? Me conta aqui ou toque em *Falar com atendente*.',
  humano:
    'Claro! Já estou te passando para um atendente humano. 🙋\n\n' +
    'Aguarda só um instante que a gente continua por aqui mesmo.',
  foraHorario:
    'Recebi sua mensagem! 🙌 Nosso atendimento humano funciona em horário comercial, mas já deixei sua conversa na fila e respondemos assim que possível.\n\n' +
    'Enquanto isso, se quiser, digite *menu* para ver as opções automáticas.',
  optOut:
    'Tudo bem, encerrei as mensagens automáticas por aqui. 👍\n\n' +
    'Se mudar de ideia, é só mandar *menu* que a gente recomeça.',
  followup1:
    'Oi{{nomeVirgula}}! Passando pra saber: conseguiu dar uma olhada nos planos do *{{empresa}}*? 👀\n\n' +
    'Se ficou alguma dúvida sobre alunos, treinos ou pagamentos, me chama aqui.\n{{checkout}}',
  followup3:
    'Oi{{nomeVirgula}}! Só reforçando: com o *{{empresa}}* você organiza alunos, treinos com IA, acompanhamento e cobranças via Pix em um só lugar — a partir de *R$ 49/mês*.\n\n' +
    'Quer que eu te ajude a escolher o plano?\n{{checkout}}',
  followup7:
    'Oi{{nomeVirgula}}! Última passada por aqui pra não te incomodar. 🙂\n\n' +
    'Quando quiser organizar sua gestão de personal em um só lugar, o *{{empresa}}* está aqui:\n{{checkout}}\n\n' +
    'É só chamar. Sucesso nos treinos! 💪',
  naoEntendi:
    'Hmm, não entendi muito bem. 😅\n\nPosso te ajudar com uma destas opções:',
  agradecimento:
    'Por nada! 😊 Se precisar de mais alguma coisa, é só chamar — ou digite *menu* para ver as opções.',
};

// Respostas rápidas do painel (editáveis). As 21 mensagens do funil.
const QUICK_REPLIES = [
  { id: 'qr01', titulo: 'Abertura — veio do Reels/Stories', categoria: 'Abertura', texto: 'Olá! Que bom que você veio pelo vídeo. 😊 O DMA10 Fit organiza seus alunos, treinos, acompanhamento e pagamentos em um só lugar. Me conta: quantos alunos você atende hoje?' },
  { id: 'qr02', titulo: 'Abertura — perguntou o preço direto', categoria: 'Abertura', texto: 'Olá! Os planos do DMA10 Fit são mensais: Bronze R$ 49, Prata R$ 79 (de R$ 99), Ouro R$ 149 (de R$ 199) e Diamante R$ 399. Detalhes no checkout: https://fit.dma10.com.br/checkout — quantos alunos você atende hoje?' },
  { id: 'qr03', titulo: 'Abertura — "quero saber mais"', categoria: 'Abertura', texto: 'Claro! O DMA10 Fit é a plataforma de gestão para personal trainers: alunos, treinos (com IA), acompanhamento, agenda e pagamentos em um só lugar. Como você controla seus alunos e cobranças hoje?' },
  { id: 'qr04', titulo: 'Apresentação em 1 mensagem', categoria: 'Apresentação', texto: 'Se hoje você controla alunos em planilha, treino no bloco de notas e cobrança no boca a boca, o DMA10 Fit resolve: cadastro de alunos, treinos com inteligência artificial, acompanhamento, agenda e mensalidade dos alunos via Pix, tudo em um só lugar. Conheça: https://fit.dma10.com.br' },
  { id: 'qr05', titulo: 'Planos e preços', categoria: 'Planos', texto: 'Planos DMA10 Fit (mensais):\n🥉 Bronze — R$ 49/mês\n🥈 Prata — de R$ 99 por R$ 79/mês\n🥇 Ouro — de R$ 199 por R$ 149/mês\n💎 Diamante — R$ 399/mês\nDetalhes e assinatura: https://fit.dma10.com.br/checkout' },
  { id: 'qr06', titulo: 'Como assinar (passo a passo)', categoria: 'Planos', texto: 'Para assinar: 1) Acesse https://fit.dma10.com.br/checkout 2) Escolha o plano 3) Entre com Google ou e-mail e senha para vincular a assinatura ao seu perfil. Se travar em alguma etapa, me manda um print aqui que eu te ajudo.' },
  { id: 'qr07', titulo: 'Objeção — "tá caro"', categoria: 'Objeções', texto: 'Entendo! Pensa assim: o plano de entrada é R$ 49/mês, menos que uma mensalidade de aluno. Em troca você sai da planilha e do boca a boca e cobra seus alunos via Pix na plataforma. Quer que eu te mostre de novo os planos?' },
  { id: 'qr08', titulo: 'Objeção — "vou pensar"', categoria: 'Objeções', texto: 'Sem problema, pensa com calma! Deixo o link aqui pra quando decidir: https://fit.dma10.com.br/checkout — qualquer dúvida, é só chamar.' },
  { id: 'qr09', titulo: 'Objeção — "tem Pix?"', categoria: 'Objeções', texto: 'Dentro do DMA10 Fit você cobra a mensalidade dos seus alunos via Pix direto pela plataforma. As formas de pagamento da sua assinatura aparecem no checkout, depois do login: https://fit.dma10.com.br/checkout' },
  { id: 'qr10', titulo: 'Travado no login / sem conta', categoria: 'Suporte', texto: 'Vamos destravar juntos! O checkout pede login (Google ou e-mail e senha) antes do pagamento. Me manda um print da tela onde travou que eu te ajudo na hora.' },
  { id: 'qr11', titulo: 'Já sou cliente', categoria: 'Suporte', texto: 'Que bom! Para entrar na sua conta: https://fit.dma10.com.br — precisa de ajuda com algo específico? Me conta aqui.' },
  { id: 'qr12', titulo: 'Fechamento — enviar checkout', categoria: 'Fechamento', texto: 'Perfeito! É só finalizar aqui: https://fit.dma10.com.br/checkout — escolhe o plano, entra com sua conta e pronto. Me avisa quando concluir que eu te ajudo nos primeiros passos. 🚀' },
  { id: 'qr13', titulo: 'Pós-assinatura — primeiros passos', categoria: 'Fechamento', texto: 'Bem-vindo(a) ao DMA10 Fit! 🎉 Primeiros passos: cadastre seus alunos, monte ou gere os treinos com IA e configure os planos para cobrar via Pix. Qualquer dúvida, chama aqui.' },
  { id: 'qr14', titulo: 'Follow-up — 1 dia', categoria: 'Follow-up', texto: 'Oi! Conseguiu dar uma olhada nos planos do DMA10 Fit? Se ficou alguma dúvida, me chama aqui. https://fit.dma10.com.br/checkout' },
  { id: 'qr15', titulo: 'Follow-up — 3 dias', categoria: 'Follow-up', texto: 'Oi! Reforçando: alunos, treinos com IA, acompanhamento e cobranças via Pix em um só lugar, a partir de R$ 49/mês. Quer ajuda para escolher o plano? https://fit.dma10.com.br/checkout' },
  { id: 'qr16', titulo: 'Follow-up — 7 dias', categoria: 'Follow-up', texto: 'Oi! Última passada pra não incomodar. Quando quiser organizar sua gestão em um só lugar: https://fit.dma10.com.br/checkout — é só chamar. 💪' },
  { id: 'qr17', titulo: 'Qualificação — quantos alunos', categoria: 'Qualificação', texto: 'Pra te indicar o melhor caminho: quantos alunos você atende hoje?' },
  { id: 'qr18', titulo: 'Qualificação — como controla hoje', categoria: 'Qualificação', texto: 'E hoje, como você controla alunos, treinos e pagamentos: planilha, bloco de notas, boca a boca...?' },
  { id: 'qr19', titulo: 'Transferência para humano', categoria: 'Suporte', texto: 'Claro! Já estou te passando para um atendente humano. Aguarda só um instante que continuamos por aqui.' },
  { id: 'qr20', titulo: 'Fora do horário', categoria: 'Suporte', texto: 'Recebi sua mensagem! Nosso atendimento humano é em horário comercial; já deixei sua conversa na fila e respondemos assim que possível.' },
  { id: 'qr21', titulo: 'Encerramento / opt-out', categoria: 'Suporte', texto: 'Tudo bem, encerrei por aqui. Se precisar, é só mandar "menu" que a gente recomeça. Sucesso! 💪' },
];

const CATEGORIES = [
  { id: 'novo', label: 'Novo lead', color: '#F5C451' },
  { id: 'qualificacao', label: 'Em qualificação', color: '#D4AF37' },
  { id: 'interessado', label: 'Interessado', color: '#7ED491' },
  { id: 'viu_planos', label: 'Viu planos', color: '#6EC1E4' },
  { id: 'objecao', label: 'Objeção', color: '#E48A6E' },
  { id: 'checkout', label: 'No checkout', color: '#B48AE0' },
  { id: 'travado_login', label: 'Travado no login', color: '#E05C5C' },
  { id: 'aguardando_humano', label: 'Aguardando humano', color: '#FF9F43' },
  { id: 'cliente', label: 'Cliente', color: '#2ECC71' },
  { id: 'followup', label: 'Follow-up', color: '#95A5A6' },
  { id: 'encerrado', label: 'Encerrado', color: '#666666' },
];

module.exports = { MESSAGES, QUICK_REPLIES, CATEGORIES };
