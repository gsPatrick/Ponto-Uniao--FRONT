/** Textos e opções do Perfil. Situações dos documentos são de exemplo. */
export const TRANSPORT = [["pe", "A pé"], ["bicicleta", "Bicicleta"], ["onibus", "Transporte público"], ["moto", "Moto"], ["carro", "Carro"]];
export const EXPERIENCE = ["Atendimento", "Supermercado", "Restaurante", "Limpeza", "Estoque", "Vendas", "Eventos", "Entregas"];
export const DOCUMENTS = [
  { id: "identidade", name: "Documento com foto", state: "ok", text: "RG ou CNH, frente e verso, com tudo legível.", details: [["Tipo", "Documento de identidade"], ["Número", "•••••••00-0"], ["Emissão", "10/03/2021"], ["Validade", "10/03/2031"], ["Enviado em", "02/09/2026"], ["Aprovado em", "03/09/2026"]] },
  { id: "selfie", name: "Selfie", state: "ok", text: "Seu rosto de frente, sem boné nem óculos escuros.", details: [["Tipo", "Foto do rosto"], ["Comparada com", "Documento com foto"], ["Enviado em", "02/09/2026"], ["Aprovado em", "03/09/2026"]] },
  { id: "endereco", name: "Comprovante de endereço", state: "ok", text: "Conta de luz, água ou telefone dos últimos três meses.", details: [["Tipo", "Conta de luz"], ["Mês da conta", "Agosto de 2026"], ["Enviado em", "02/09/2026"], ["Aprovado em", "04/09/2026"]] },
  { id: "alimentos", name: "Curso de manipulação de alimentos", state: "falta", text: "Se você já tem o certificado, envie. Algumas lojas pedem." },
];
