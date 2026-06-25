import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Edit2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export interface EditFieldConfig {
  name: string;
  label: string;
  type: "text" | "textarea" | "select" | "date" | "number" | "email" | "tel" | "user-select";
  placeholder?: string;
  required?: boolean;
  options?: Array<{ value: string | number; label: string }>;
  userSelectTable?: string;
  userSelectLabelCol?: string;
  rows?: number;
  pattern?: string;
}

export interface EditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  tableName: string;
  record: Record<string, any>;
  fields: EditFieldConfig[];
  onSuccess?: (updatedData: any) => void;
  triggerButtonLabel?: string;
  triggerVariant?: "default" | "outline" | "ghost" | "secondary";
}

function useUserSelectOptions(fields: EditFieldConfig[]) {
  const [optionsMap, setOptionsMap] = useState<Record<string, Array<{ value: string; label: string }>>>({});

  useEffect(() => {
    const userSelectFields = fields.filter((f) => f.type === "user-select" && f.userSelectTable);
    if (userSelectFields.length === 0) return;

    userSelectFields.forEach(async (field) => {
      const labelCol = field.userSelectLabelCol ?? "full_name";
      const { data } = await supabase
        .from(field.userSelectTable as any)
        .select(`id,${labelCol}`)
        .order(labelCol);
      if (data) {
        setOptionsMap((prev) => ({
          ...prev,
          [field.name]: data.map((r: any) => ({ value: r.id, label: r[labelCol] ?? r.id })),
        }));
      }
    });
  }, [fields]);

  return optionsMap;
}

export function EditDialog({
  open,
  onOpenChange,
  title,
  description,
  tableName,
  record,
  fields,
  onSuccess,
  triggerButtonLabel = "Editar",
  triggerVariant = "outline",
}: EditDialogProps) {
  const qc = useQueryClient();
  const [formData, setFormData] = useState<Record<string, any>>(record);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const userSelectOptions = useUserSelectOptions(fields);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    fields.forEach((field) => {
      if (field.required && !formData[field.name]) {
        newErrors[field.name] = `${field.label} é obrigatório`;
      }

      if (field.type === "email" && formData[field.name]) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData[field.name])) {
          newErrors[field.name] = "Email inválido";
        }
      }

      if (field.type === "tel" && formData[field.name]) {
        const phoneDigits = formData[field.name].replace(/\D/g, "");
        // Aceitar telefones com 8+ dígitos (Supabase requer mínimo 8)
        if (phoneDigits.length < 8) {
          newErrors[field.name] = "Telefone deve ter no mínimo 8 dígitos";
        }
      }

      if (field.pattern && formData[field.name]) {
        const regex = new RegExp(field.pattern);
        if (!regex.test(formData[field.name])) {
          newErrors[field.name] = `${field.label} inválido`;
        }
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const update = useMutation({
    mutationFn: async () => {
      const { phone_normalized, whatsapp_normalized, ...dataToUpdate } = formData;

      // Converter sentinela "nenhum" para null nos campos user-select
      for (const field of fields) {
        if (field.type === "user-select" && dataToUpdate[field.name] === "__none__") {
          dataToUpdate[field.name] = null;
        }
      }

      const { error } = await supabase
        .from(tableName)
        .update(dataToUpdate)
        .eq("id", record.id);

      if (error) throw error;
      return dataToUpdate;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: [tableName] });
      toast.success(`${title} atualizado com sucesso`);
      onOpenChange(false);
      onSuccess?.(data);
    },
    onError: (error: any) => {
      toast.error(error.message || "Erro ao atualizar");
      console.error("Update error:", error);
    },
  });

  const handleChange = (fieldName: string, value: any) => {
    setFormData((prev) => ({ ...prev, [fieldName]: value }));
    if (errors[fieldName]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[fieldName];
        return newErrors;
      });
    }
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    update.mutate();
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description && <p className="text-sm text-muted-foreground mt-2">{description}</p>}
          </DialogHeader>

          <div className="grid gap-4 py-4">
            {fields.map((field) => (
              <div key={field.name} className="grid gap-2">
                <Label htmlFor={field.name} className="text-sm font-medium">
                  {field.label}
                  {field.required && <span className="text-red-500 ml-1">*</span>}
                </Label>

                {field.type === "text" && (
                  <Input
                    id={field.name}
                    type="text"
                    value={formData[field.name] ?? ""}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    placeholder={field.placeholder}
                    className={errors[field.name] ? "border-red-500" : ""}
                  />
                )}

                {field.type === "email" && (
                  <Input
                    id={field.name}
                    type="email"
                    value={formData[field.name] ?? ""}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    placeholder={field.placeholder}
                    className={errors[field.name] ? "border-red-500" : ""}
                  />
                )}

                {field.type === "tel" && (
                  <Input
                    id={field.name}
                    type="tel"
                    value={formData[field.name] ?? ""}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    placeholder={field.placeholder}
                    className={errors[field.name] ? "border-red-500" : ""}
                  />
                )}

                {field.type === "number" && (
                  <Input
                    id={field.name}
                    type="number"
                    value={formData[field.name] ?? ""}
                    onChange={(e) =>
                      handleChange(field.name, e.target.value ? parseFloat(e.target.value) : null)
                    }
                    placeholder={field.placeholder}
                    className={errors[field.name] ? "border-red-500" : ""}
                  />
                )}

                {field.type === "date" && (
                  <Input
                    id={field.name}
                    type="date"
                    value={formData[field.name] ?? ""}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    className={errors[field.name] ? "border-red-500" : ""}
                  />
                )}

                {field.type === "textarea" && (
                  <Textarea
                    id={field.name}
                    value={formData[field.name] ?? ""}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    placeholder={field.placeholder}
                    rows={field.rows ?? 4}
                    className={errors[field.name] ? "border-red-500" : ""}
                  />
                )}

                {field.type === "select" && (
                  <Select
                    value={formData[field.name] ?? ""}
                    onValueChange={(value) => handleChange(field.name, value)}
                  >
                    <SelectTrigger className={errors[field.name] ? "border-red-500" : ""}>
                      <SelectValue placeholder="Selecione..." />
                    </SelectTrigger>
                    <SelectContent>
                      {field.options?.map((opt) => (
                        <SelectItem key={opt.value} value={String(opt.value)}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                {field.type === "user-select" && (
                  <Select
                    value={formData[field.name] ?? ""}
                    onValueChange={(value) => handleChange(field.name, value)}
                  >
                    <SelectTrigger className={errors[field.name] ? "border-red-500" : ""}>
                      <SelectValue placeholder="Selecione um colaborador..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">— Nenhum —</SelectItem>
                      {(userSelectOptions[field.name] ?? []).map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                {errors[field.name] && (
                  <span className="text-xs text-red-500">{errors[field.name]}</span>
                )}
              </div>
            ))}
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSubmit} disabled={update.isPending} className="gap-2">
              {update.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function EditDialogButton({
  title,
  tableName,
  record,
  fields,
  onSuccess,
  size = "sm",
  variant = "outline",
  label = "Editar",
}: Omit<EditDialogProps, "open" | "onOpenChange" | "triggerButtonLabel" | "triggerVariant"> & {
  size?: "sm" | "md" | "lg";
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant={variant}
        size={size}
        onClick={() => setOpen(true)}
        className="gap-2"
      >
        <Edit2 size={16} /> {label}
      </Button>

      <EditDialog
        open={open}
        onOpenChange={setOpen}
        title={title}
        tableName={tableName}
        record={record}
        fields={fields}
        onSuccess={onSuccess}
      />
    </>
  );
}
