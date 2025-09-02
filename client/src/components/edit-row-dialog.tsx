import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { csvRecordValidationSchema } from "@shared/schema";
import { z } from "zod";

interface ProcessedRow {
  rowIndex: number;
  data: any;
  errors: string[];
  isValid: boolean;
}

interface EditRowDialogProps {
  row: ProcessedRow;
  open: boolean;
  onClose: () => void;
  onSave: (updatedData: any) => void;
}

export function EditRowDialog({ row, open, onClose, onSave }: EditRowDialogProps) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    timeSpent: "",
    phoneNumber: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isValid, setIsValid] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (row) {
      setFormData({
        name: row.data.name || "",
        email: row.data.email || "",
        timeSpent: row.data.timeSpent?.toString() || "",
        phoneNumber: row.data.phoneNumber || "",
      });
      setErrors({});
    }
  }, [row]);

  useEffect(() => {
    validateForm();
  }, [formData]);

  const validateForm = () => {
    try {
      csvRecordValidationSchema.parse({
        ...formData,
        timeSpent: parseInt(formData.timeSpent) || 0,
      });
      setErrors({});
      setIsValid(true);
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors: Record<string, string> = {};
        error.errors.forEach((err) => {
          if (err.path[0]) {
            fieldErrors[err.path[0].toString()] = err.message;
          }
        });
        setErrors(fieldErrors);
      }
      setIsValid(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSave = () => {
    if (!isValid) {
      toast({
        title: "خطأ في التحقق",
        description: "يرجى إصلاح جميع الأخطاء قبل الحفظ",
        variant: "destructive",
      });
      return;
    }

    const updatedData = {
      ...formData,
      timeSpent: parseInt(formData.timeSpent) || 0,
    };

    onSave(updatedData);
    toast({
      title: "تم تحديث الصف",
      description: "تم حفظ التغييرات بنجاح",
    });
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md" data-testid="dialog-edit-row">
        <DialogHeader>
          <DialogTitle>تحرير الصف {row.rowIndex}</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">الاسم</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleInputChange("name", e.target.value)}
              className={errors.name ? "border-red-300" : ""}
              data-testid="input-edit-name"
            />
            {errors.name && (
              <p className="text-sm text-red-600" data-testid="error-name">{errors.name}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">البريد الإلكتروني</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => handleInputChange("email", e.target.value)}
              className={errors.email ? "border-red-300" : ""}
              data-testid="input-edit-email"
            />
            {errors.email && (
              <p className="text-sm text-red-600" data-testid="error-email">{errors.email}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="timeSpent">الوقت المستغرق</Label>
            <Input
              id="timeSpent"
              type="number"
              value={formData.timeSpent}
              onChange={(e) => handleInputChange("timeSpent", e.target.value)}
              className={errors.timeSpent ? "border-red-300" : ""}
              data-testid="input-edit-timeSpent"
            />
            {errors.timeSpent && (
              <p className="text-sm text-red-600" data-testid="error-timeSpent">{errors.timeSpent}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="phoneNumber">رقم الهاتف</Label>
            <Input
              id="phoneNumber"
              value={formData.phoneNumber}
              onChange={(e) => handleInputChange("phoneNumber", e.target.value)}
              className={errors.phoneNumber ? "border-red-300" : ""}
              data-testid="input-edit-phoneNumber"
            />
            {errors.phoneNumber && (
              <p className="text-sm text-red-600" data-testid="error-phoneNumber">{errors.phoneNumber}</p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} data-testid="button-cancel">
            إلغاء
          </Button>
          <Button 
            onClick={handleSave} 
            disabled={!isValid}
            data-testid="button-save"
          >
            حفظ التغييرات
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
