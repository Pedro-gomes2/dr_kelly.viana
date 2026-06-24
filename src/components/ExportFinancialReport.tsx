import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { FileDown, FileText } from "lucide-react";
import { toast } from "sonner";
import { formatCurrency, formatDate } from "@/lib/dashboards";

interface ExportFinancialReportProps {
  clientId: string;
  clientName: string;
}

export function ExportFinancialReport({ clientId, clientName }: ExportFinancialReportProps) {
  const { data: contracts = [] } = useQuery({
    queryKey: ["contracts-export", clientId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contracts")
        .select("*")
        .eq("client_id", clientId)
        .eq("is_deleted", false);
      return error ? [] : (data ?? []);
    },
  });

  const { data: installments = [] } = useQuery({
    queryKey: ["installments-export", clientId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("installments")
        .select("*")
        .eq("client_id", clientId);
      return error ? [] : (data ?? []);
    },
  });

  const exportToCSV = () => {
    try {
      // Header
      const headers = [
        "Contrato",
        "Parcela",
        "Valor",
        "Data Vencimento",
        "Status",
        "Data Pagamento",
      ];

      // Dados
      const rows = installments.map((inst) => {
        const contract = contracts.find((c) => c.id === inst.contract_id);
        return [
          contract?.title || "N/A",
          inst.installment_number || "",
          inst.amount || "",
          inst.due_date ? new Date(inst.due_date).toLocaleDateString("pt-BR") : "",
          inst.status || "",
          inst.paid_at ? new Date(inst.paid_at).toLocaleDateString("pt-BR") : "",
        ];
      });

      // Criar CSV
      const csv = [
        [
          `RELATÓRIO FINANCEIRO - ${clientName}`,
          "",
          "",
          "",
          "",
          new Date().toLocaleDateString("pt-BR"),
        ],
        [],
        headers,
        ...rows,
      ]
        .map((row) => row.map((cell) => `"${cell}"`).join(","))
        .join("\n");

      // Download
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `relatorio_financeiro_${clientName}_${new Date().getTime()}.csv`
      );
      link.click();
      toast.success("Relatório CSV exportado com sucesso");
    } catch (error) {
      toast.error("Erro ao exportar CSV");
    }
  };

  const exportToJSON = () => {
    try {
      const data = {
        cliente: clientName,
        dataExportacao: new Date().toLocaleString("pt-BR"),
        contratos: contracts.map((c) => ({
          id: c.id,
          titulo: c.title,
          status: c.status,
          valorTotal: c.total_value,
          dataAssinatura: c.signed_at,
          parcelas: installments
            .filter((i) => i.contract_id === c.id)
            .map((i) => ({
              numero: i.installment_number,
              valor: i.amount,
              vencimento: i.due_date,
              status: i.status,
              dataPagamento: i.paid_at,
            })),
        })),
        resumo: {
          totalContratos: contracts.length,
          totalParcelas: installments.length,
          totalPago: installments
            .filter((i) => i.status === "paga")
            .reduce((sum, i) => sum + (i.amount || 0), 0),
          totalPendente: installments
            .filter((i) => i.status === "pendente")
            .reduce((sum, i) => sum + (i.amount || 0), 0),
          totalAtrasado: installments
            .filter((i) => i.status === "atrasada")
            .reduce((sum, i) => sum + (i.amount || 0), 0),
        },
      };

      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: "application/json" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `relatorio_financeiro_${clientName}_${new Date().getTime()}.json`
      );
      link.click();
      toast.success("Relatório JSON exportado com sucesso");
    } catch (error) {
      toast.error("Erro ao exportar JSON");
    }
  };

  const exportToHTML = () => {
    try {
      const totalPago = installments
        .filter((i) => i.status === "paga")
        .reduce((sum, i) => sum + (i.amount || 0), 0);
      const totalPendente = installments
        .filter((i) => i.status === "pendente")
        .reduce((sum, i) => sum + (i.amount || 0), 0);
      const totalAtrasado = installments
        .filter((i) => i.status === "atrasada")
        .reduce((sum, i) => sum + (i.amount || 0), 0);

      const html = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Relatório Financeiro - ${clientName}</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
        .container { background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); max-width: 900px; margin: 0 auto; }
        h1 { color: #333; border-bottom: 3px solid #0066cc; padding-bottom: 10px; }
        h2 { color: #0066cc; margin-top: 30px; border-bottom: 2px solid #e0e0e0; padding-bottom: 5px; }
        .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin: 20px 0; }
        .summary-card { padding: 20px; background: #f9f9f9; border-left: 4px solid; border-radius: 4px; }
        .summary-card.paid { border-color: #10b981; }
        .summary-card.pending { border-color: #f59e0b; }
        .summary-card.overdue { border-color: #ef4444; }
        .summary-card h3 { margin: 0 0 10px 0; color: #666; font-size: 12px; text-transform: uppercase; }
        .summary-card .value { font-size: 24px; font-weight: bold; color: #333; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        th { background: #0066cc; color: white; padding: 12px; text-align: left; font-weight: 600; }
        td { padding: 12px; border-bottom: 1px solid #e0e0e0; }
        tr:hover { background: #f9f9f9; }
        .status-paid { background: #d4edda; color: #155724; padding: 4px 8px; border-radius: 4px; }
        .status-pending { background: #fff3cd; color: #856404; padding: 4px 8px; border-radius: 4px; }
        .status-overdue { background: #f8d7da; color: #721c24; padding: 4px 8px; border-radius: 4px; }
        .footer { margin-top: 40px; text-align: center; color: #999; font-size: 12px; }
    </style>
</head>
<body>
    <div class="container">
        <h1>Relatório Financeiro</h1>
        <p><strong>Cliente:</strong> ${clientName}</p>
        <p><strong>Data de Geração:</strong> ${new Date().toLocaleDateString("pt-BR")} às ${new Date().toLocaleTimeString("pt-BR")}</p>

        <h2>Resumo Financeiro</h2>
        <div class="summary">
            <div class="summary-card paid">
                <h3>Total Pago</h3>
                <div class="value">${formatCurrency(totalPago)}</div>
            </div>
            <div class="summary-card pending">
                <h3>Total Pendente</h3>
                <div class="value">${formatCurrency(totalPendente)}</div>
            </div>
            <div class="summary-card overdue">
                <h3>Total Atrasado</h3>
                <div class="value">${formatCurrency(totalAtrasado)}</div>
            </div>
        </div>

        <h2>Parcelas Detalhadas</h2>
        <table>
            <thead>
                <tr>
                    <th>Contrato</th>
                    <th>Parcela</th>
                    <th>Valor</th>
                    <th>Vencimento</th>
                    <th>Status</th>
                    <th>Pagamento</th>
                </tr>
            </thead>
            <tbody>
                ${installments
                  .map((inst) => {
                    const contract = contracts.find((c) => c.id === inst.contract_id);
                    const statusClass = `status-${inst.status}`;
                    return `
                    <tr>
                        <td>${contract?.title || "N/A"}</td>
                        <td>#${inst.installment_number}</td>
                        <td>${formatCurrency(inst.amount || 0)}</td>
                        <td>${formatDate(inst.due_date)}</td>
                        <td><span class="${statusClass}">${inst.status}</span></td>
                        <td>${inst.paid_at ? formatDate(inst.paid_at) : "-"}</td>
                    </tr>
                    `;
                  })
                  .join("")}
            </tbody>
        </table>

        <div class="footer">
            <p>Documento gerado automaticamente pelo Sistema de Gestão Jurídica</p>
        </div>
    </div>
</body>
</html>
      `;

      const blob = new Blob([html], { type: "text/html;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `relatorio_financeiro_${clientName}_${new Date().getTime()}.html`
      );
      link.click();
      toast.success("Relatório HTML exportado com sucesso");
    } catch (error) {
      toast.error("Erro ao exportar HTML");
    }
  };

  return (
    <div className="flex gap-2 flex-wrap">
      <Button
        size="sm"
        variant="outline"
        onClick={exportToCSV}
        className="gap-2"
        title="Exportar para CSV (Excel)"
      >
        <FileDown className="h-4 w-4" />
        CSV
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={exportToHTML}
        className="gap-2"
        title="Exportar para HTML (Imprimir)"
      >
        <FileText className="h-4 w-4" />
        HTML
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={exportToJSON}
        className="gap-2"
        title="Exportar para JSON"
      >
        <FileDown className="h-4 w-4" />
        JSON
      </Button>
    </div>
  );
}
