import React, { createContext, useContext, useState } from "react";

export interface ClientContextType {
  clientId: string;

  // Dados compartilhados
  client: any;
  processes: any[];
  tasks: any[];
  events: any[];
  contracts: any[];
  leads: any[];

  // Estado de expansão
  expandedProcessId: string | null;
  setExpandedProcessId: (id: string | null) => void;

  expandedTaskId: string | null;
  setExpandedTaskId: (id: string | null) => void;

  expandedContractId: string | null;
  setExpandedContractId: (id: string | null) => void;

  expandedEventId: string | null;
  setExpandedEventId: (id: string | null) => void;

  // Filtros
  selectedResponsible: string | null;
  setSelectedResponsible: (id: string | null) => void;

  selectedTaskStatus: string | null;
  setSelectedTaskStatus: (status: string | null) => void;
}

const ClientContextInstance = createContext<ClientContextType | undefined>(undefined);

export function useClientContext() {
  const context = useContext(ClientContextInstance);
  if (!context) {
    throw new Error("useClientContext deve ser usado dentro de ClientContextProvider");
  }
  return context;
}

export function ClientContextProvider({
  children,
  clientId,
  client,
  processes,
  tasks,
  events,
  contracts,
  leads,
}: {
  children: React.ReactNode;
  clientId: string;
  client: any;
  processes: any[];
  tasks: any[];
  events: any[];
  contracts: any[];
  leads: any[];
}) {
  const [expandedProcessId, setExpandedProcessId] = useState<string | null>(null);
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [expandedContractId, setExpandedContractId] = useState<string | null>(null);
  const [expandedEventId, setExpandedEventId] = useState<string | null>(null);
  const [selectedResponsible, setSelectedResponsible] = useState<string | null>(null);
  const [selectedTaskStatus, setSelectedTaskStatus] = useState<string | null>(null);

  const value: ClientContextType = {
    clientId,
    client,
    processes,
    tasks,
    events,
    contracts,
    leads,
    expandedProcessId,
    setExpandedProcessId,
    expandedTaskId,
    setExpandedTaskId,
    expandedContractId,
    setExpandedContractId,
    expandedEventId,
    setExpandedEventId,
    selectedResponsible,
    setSelectedResponsible,
    selectedTaskStatus,
    setSelectedTaskStatus,
  };

  return (
    <ClientContextInstance.Provider value={value}>
      {children}
    </ClientContextInstance.Provider>
  );
}
