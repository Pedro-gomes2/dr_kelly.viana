# 🗑️ Feature: Botão de Deletar

Sistema completo de deleção com confirmação para todos os tipos de dados.

## 📁 Arquivos Criados

### Hook
- **`src/hooks/use-delete.ts`** — Hook reutilizável que encapsula a lógica de deleção

### Componentes
- **`src/components/delete-button.tsx`** — Botão com diálogo de confirmação
- **`src/components/detail-header-with-delete.tsx`** — Header de detalhe com botão integrado

## 🚀 Como Usar

### Opção 1: Botão Isolado

```tsx
import { DeleteButton } from "@/components/delete-button";

export function MyComponent() {
  return (
    <DeleteButton
      table="tasks"
      id={task.id}
      name={task.title}
      onSuccess={() => navigate("/tarefas")}
    />
  );
}
```

### Opção 2: Header com Botão Integrado

```tsx
import { DetailHeader } from "@/components/detail-header-with-delete";

export function TaskDetailPanel({ taskId }: { taskId: string }) {
  const task = useQuery({...});

  return (
    <>
      <DetailHeader
        title={task.title}
        subtitle={`Vencimento: ${format(new Date(task.due_at), "dd/MM/yyyy")}`}
        table="tasks"
        id={task.id}
        onBack={() => navigate("/tarefas")}
        onDelete={() => navigate("/tarefas")}
      />
      {/* Resto do conteúdo */}
    </>
  );
}
```

## 📊 Tabelas Suportadas

| Tabela | Uso |
|--------|-----|
| `processes` | Deletar processos judiciais |
| `tasks` | Deletar tarefas |
| `clients` | Deletar clientes |
| `contracts` | Deletar contratos |
| `documents` | Deletar documentos |

## ✨ Recursos

✅ **Soft Delete** — Marca `is_deleted = true` (preserva dados)  
✅ **Confirmação** — Diálogo de alerta antes de deletar  
✅ **Toast Notification** — Feedback visual ao deletar  
✅ **Cache Invalidation** — Atualiza React Query automaticamente  
✅ **Reutilizável** — Funciona com qualquer tabela  
✅ **Português** — UI completamente em português

## 🔧 Props do DeleteButton

```tsx
interface DeleteButtonProps {
  table: "processes" | "tasks" | "clients" | "contracts" | "documents";
  id: string;                    // ID do item a deletar
  name?: string;                 // Nome para exibir no diálogo
  variant?: "default" | "destructive" | "outline"; // Estilo do botão
  size?: "default" | "sm" | "lg"; // Tamanho do botão
  className?: string;            // Classes Tailwind customizadas
  onSuccess?: () => void;        // Callback após sucesso
  showIcon?: boolean;            // Mostra ícone de lixeira (default: true)
  text?: string;                 // Texto do botão (default: "Deletar")
}
```

## 📋 Exemplos de Integração

### Em ProcessDetailPanel
```tsx
<DetailHeader
  title={`Processo ${process.process_number}`}
  subtitle={`Status: ${process.status}`}
  table="processes"
  id={process.id}
  onBack={() => navigate("/processos")}
  onDelete={() => navigate("/processos")}
/>
```

### Em TaskDetailPanel
```tsx
<DetailHeader
  title={task.title}
  subtitle={`Vencimento: ${format(new Date(task.due_at), "dd/MM/yyyy")}`}
  table="tasks"
  id={task.id}
  onBack={() => navigate("/tarefas")}
  onDelete={() => navigate("/tarefas")}
/>
```

### Em ClientDetailPanel
```tsx
<DetailHeader
  title={client.name}
  subtitle={`CNPJ: ${client.cnpj}`}
  table="clients"
  id={client.id}
  onBack={() => navigate("/clientes")}
  onDelete={() => navigate("/clientes")}
/>
```

### Em ContractDetailPanel
```tsx
<DetailHeader
  title={`Contrato ${contract.number}`}
  subtitle={`Valor: R$ ${contract.value.toLocaleString("pt-BR")}`}
  table="contracts"
  id={contract.id}
  onBack={() => navigate("/contratos")}
  onDelete={() => navigate("/contratos")}
/>
```

### Em DocumentViewer
```tsx
<DetailHeader
  title={document.file_name}
  subtitle={`Tipo: ${document.document_type}`}
  table="documents"
  id={document.id}
  onBack={() => navigate("/documentos")}
  onDelete={() => navigate("/documentos")}
/>
```

## 🔄 Fluxo de Execução

1. **Click** — Usuário clica no botão "Deletar"
2. **Diálogo** — Exibe confirmação com nome do item
3. **Confirm** — Usuário clica "Deletar" no diálogo
4. **Mutation** — Mutation envia `is_deleted = true` ao Supabase
5. **Invalidate** — Cache de React Query é invalidado
6. **Toast** — Notificação de sucesso é exibida
7. **Callback** — `onSuccess()` é chamado (navegação, etc)

## 🛡️ Segurança

- ✅ Soft delete (dados não são permanentemente deletados)
- ✅ Confirmação obrigatória
- ✅ Validação de ID
- ✅ Tratamento de erros
- ✅ Disable durante operação (evita clicks duplos)

## 🔍 Como Testar

```bash
# 1. Importar DeleteButton em um componente
import { DeleteButton } from "@/components/delete-button";

# 2. Usar em sua UI
<DeleteButton
  table="tasks"
  id="task-id-123"
  name="Minha Tarefa"
  onSuccess={() => console.log("Deletado!")}
/>

# 3. Clicar no botão
# 4. Confirmar no diálogo
# 5. Ver toast de sucesso
# 6. Verificar que is_deleted=true no Supabase
```

## 📝 Notas

- Deleções são **soft** (não removem dados)
- Use `is_deleted = false` nas queries para filtrar dados ativos
- O cache é invalidado automaticamente
- Notificações usam `sonner` toast
