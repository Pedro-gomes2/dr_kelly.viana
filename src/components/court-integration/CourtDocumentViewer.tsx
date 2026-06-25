import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, FileText, ExternalLink, Calendar } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { CourtDocument } from "@/lib/court-integration-types";

interface CourtDocumentViewerProps {
  processNumber?: string;
}

export function CourtDocumentViewer({ processNumber }: CourtDocumentViewerProps) {
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);

  const { data: documents, isLoading } = useQuery({
    queryKey: ["court-documents", processNumber],
    queryFn: async () => {
      let query = supabase
        .from("documents")
        .select("*")
        .eq("is_deleted", false)
        .order("created_at", { ascending: false });

      if (processNumber) {
        query = query.eq("process_number", processNumber);
      }

      const { data, error } = await query;
      if (error) {
        console.warn("Erro ao buscar documentos:", error);
        return [];
      }
      return data || [];
    },
  });

  const documentTypeIcons: Record<string, string> = {
    ruling: "⚖️",
    decision: "📋",
    hearing_notice: "📞",
    appeal: "📤",
    petition: "📝",
    other: "📄",
  };

  const documentTypeLabels: Record<string, string> = {
    ruling: "Sentença",
    decision: "Decisão",
    hearing_notice: "Aviso de Audiência",
    appeal: "Recurso",
    petition: "Petição",
    other: "Outro",
  };

  const selectedDoc = documents?.find((d) => d.id === selectedDocId);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin inline-block w-8 h-8 border-4 border-gray-300 border-t-blue-500 rounded-full" />
          <p className="mt-4 text-muted-foreground">Carregando documentos...</p>
        </div>
      </div>
    );
  }

  if (!documents || documents.length === 0) {
    return (
      <Card className="glass border-white/10">
        <CardHeader>
          <CardTitle>Documentos de Tribunal</CardTitle>
        </CardHeader>
        <CardContent className="text-center py-8">
          <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p className="text-muted-foreground">Nenhum documento disponível</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Lista de Documentos */}
      <div className="lg:col-span-1">
        <Card className="glass border-white/10 h-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="h-4 w-4" />
              Documentos
            </CardTitle>
            <CardDescription>{documents.length} documento(s)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-[600px] overflow-y-auto">
              {documents.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => setSelectedDocId(doc.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-all ${
                    selectedDocId === doc.id
                      ? "border-blue-500/50 bg-blue-500/10"
                      : "border-white/10 bg-white/5 hover:bg-white/10"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <span className="text-lg flex-shrink-0">
                      {
                        documentTypeIcons[
                          doc.document_type as keyof typeof documentTypeIcons
                        ] || "📄"
                      }
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {
                          documentTypeLabels[
                            doc.document_type as keyof typeof documentTypeLabels
                          ] || doc.document_type
                        }
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {new Date(doc.created_at).toLocaleDateString("pt-BR")}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Visualizador de Documento */}
      <div className="lg:col-span-2">
        {selectedDoc ? (
          <Card className="glass border-white/10 h-full">
            <CardHeader className="flex flex-row items-start justify-between space-y-0">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <span>
                    {
                      documentTypeIcons[
                        selectedDoc.document_type as keyof typeof documentTypeIcons
                      ] || "📄"
                    }
                  </span>
                  {
                    documentTypeLabels[
                      selectedDoc.document_type as keyof typeof documentTypeLabels
                    ] || selectedDoc.document_type
                  }
                </CardTitle>
                <CardDescription className="mt-2 space-y-1">
                  <p>Arquivo: {selectedDoc.file_name || "Sem nome"}</p>
                  <p>
                    Criado em:{" "}
                    {new Date(selectedDoc.created_at).toLocaleDateString("pt-BR")}
                  </p>
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={() => {
                  if (selectedDoc.document_url) {
                    window.open(selectedDoc.document_url, "_blank");
                  }
                }}
                disabled={!selectedDoc.document_url}
              >
                <Download className="h-4 w-4" />
                Download
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {selectedDoc.summary && (
                <div>
                  <h4 className="text-sm font-semibold mb-2">Resumo</h4>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {selectedDoc.summary}
                  </p>
                </div>
              )}

              {selectedDoc.key_points && Array.isArray(selectedDoc.key_points) && (
                <div>
                  <h4 className="text-sm font-semibold mb-2">Pontos-chave</h4>
                  <ul className="space-y-1">
                    {(selectedDoc.key_points as string[]).map((point, idx) => (
                      <li key={idx} className="text-sm text-muted-foreground flex items-start gap-2">
                        <span className="text-blue-400 flex-shrink-0">•</span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedDoc.metadata && (
                <div>
                  <h4 className="text-sm font-semibold mb-2">Metadados</h4>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {typeof selectedDoc.metadata === "object" && selectedDoc.metadata !== null
                      ? Object.entries(selectedDoc.metadata).map(([key, value]) => (
                          <div key={key} className="p-2 bg-white/5 rounded border border-white/10">
                            <p className="text-muted-foreground capitalize">{key}</p>
                            <p className="font-medium">{String(value)}</p>
                          </div>
                        ))
                      : null}
                  </div>
                </div>
              )}

              {selectedDoc.document_url && (
                <Button
                  variant="outline"
                  className="w-full gap-2"
                  onClick={() => window.open(selectedDoc.document_url, "_blank")}
                >
                  <ExternalLink className="h-4 w-4" />
                  Abrir documento completo
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card className="glass border-white/10 h-full flex items-center justify-center">
            <div className="text-center py-12">
              <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-muted-foreground">Selecione um documento para visualizar</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
