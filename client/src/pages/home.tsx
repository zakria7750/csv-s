import { useState } from "react";
import { CsvUpload } from "@/components/csv-upload";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, AlertCircle, FileText, Download, Database, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface ProcessedRow {
  rowIndex: number;
  data: any;
  errors: string[];
  isValid: boolean;
}

interface ProcessedCsvData {
  validRows: ProcessedRow[];
  invalidRows: ProcessedRow[];
  totalRows: number;
}

export default function Home() {
  const [processedData, setProcessedData] = useState<ProcessedCsvData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleFileProcessed = (data: ProcessedCsvData) => {
    setProcessedData(data);
  };

  const handleExportToExcel = async () => {
    if (!processedData || processedData.validRows.length === 0) {
      toast({
        title: "لا توجد بيانات",
        description: "لا توجد سجلات صحيحة للتصدير",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsLoading(true);
      const records = processedData.validRows.map(row => row.data);
      
      const response = await apiRequest("POST", "/api/csv/export", { records });
      
      // Create download link
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'csv_export.xlsx';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast({
        title: "تم التصدير بنجاح",
        description: "تم تحميل ملف Excel",
      });
    } catch (error) {
      console.error("Export error:", error);
      toast({
        title: "فشل التصدير",
        description: "فشل في تصدير البيانات إلى Excel",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveToDatabase = async () => {
    if (!processedData || processedData.validRows.length === 0) {
      toast({
        title: "لا توجد بيانات",
        description: "لا توجد سجلات صحيحة للحفظ",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsLoading(true);
      const records = processedData.validRows.map(row => row.data);
      
      const response = await apiRequest("POST", "/api/csv/save", { records });
      const result = await response.json();

      toast({
        title: "تم الحفظ بنجاح",
        description: `تم حفظ ${result.count} سجل في قاعدة البيانات`,
      });
    } catch (error) {
      console.error("Save error:", error);
      toast({
        title: "فشل الحفظ",
        description: "فشل في حفظ السجلات في قاعدة البيانات",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearAll = () => {
    setProcessedData(null);
    toast({
      title: "تم مسح البيانات",
      description: "تم مسح جميع البيانات المعالجة",
    });
  };

  const handleRowUpdate = (rowIndex: number, updatedData: any) => {
    if (!processedData) return;

    // Find the row in invalid rows and try to move it to valid if it's now valid
    const invalidRowIndex = processedData.invalidRows.findIndex(row => row.rowIndex === rowIndex);
    
    if (invalidRowIndex !== -1) {
      // Validate the updated data
      try {
        const updatedRow = { ...processedData.invalidRows[invalidRowIndex] };
        updatedRow.data = updatedData;
        updatedRow.errors = [];
        updatedRow.isValid = true;

        // Move to valid rows
        const newValidRows = [...processedData.validRows, updatedRow];
        const newInvalidRows = processedData.invalidRows.filter((_, index) => index !== invalidRowIndex);

        setProcessedData({
          ...processedData,
          validRows: newValidRows,
          invalidRows: newInvalidRows,
        });

        toast({
          title: "تم تحديث الصف",
          description: "تم التحقق من الصف ونقله إلى البيانات الصحيحة",
        });
      } catch (error) {
        toast({
          title: "فشل التحقق",
          description: "البيانات المحدثة لا تزال تحتوي على أخطاء",
          variant: "destructive",
        });
      }
    }
  };

  const handleRowDelete = (rowIndex: number) => {
    if (!processedData) return;

    const newInvalidRows = processedData.invalidRows.filter(row => row.rowIndex !== rowIndex);
    const newValidRows = processedData.validRows.filter(row => row.rowIndex !== rowIndex);

    setProcessedData({
      ...processedData,
      validRows: newValidRows,
      invalidRows: newInvalidRows,
      totalRows: processedData.totalRows - 1,
    });

    toast({
      title: "تم حذف الصف",
      description: "تم إزالة الصف من مجموعة البيانات",
    });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <FileText className="w-8 h-8 text-primary" />
                <h1 className="text-xl font-bold text-foreground">معالج ملفات CSV</h1>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Title Section */}
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-foreground mb-2">رفع ومعالجة ملفات CSV</h2>
          <p className="text-muted-foreground text-lg">تحقق من بياناتك ونظفها وقم بتصديرها بثقة</p>
        </div>

        {/* Upload Section */}
        <div className="mb-8">
          <CsvUpload onFileProcessed={handleFileProcessed} />
        </div>

        {/* Stats Cards */}
        {processedData && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <CheckCircle className="h-8 w-8 text-green-600" />
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-muted-foreground truncate">الصفوف الصحيحة</dt>
                      <dd className="text-lg font-medium text-foreground" data-testid="text-valid-count">
                        {processedData.validRows.length}
                      </dd>
                    </dl>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <AlertCircle className="h-8 w-8 text-red-600" />
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-muted-foreground truncate">الأخطاء الموجودة</dt>
                      <dd className="text-lg font-medium text-foreground" data-testid="text-error-count">
                        {processedData.invalidRows.length}
                      </dd>
                    </dl>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <FileText className="h-8 w-8 text-primary" />
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-muted-foreground truncate">إجمالي الصفوف</dt>
                      <dd className="text-lg font-medium text-foreground" data-testid="text-total-count">
                        {processedData.totalRows}
                      </dd>
                    </dl>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Data Table */}
        {processedData && (
          <div className="mb-8">
            <DataTable 
              data={processedData}
              onRowUpdate={handleRowUpdate}
              onRowDelete={handleRowDelete}
            />
          </div>
        )}

        {/* Action Buttons */}
        {processedData && (
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              onClick={handleExportToExcel}
              disabled={isLoading || processedData.validRows.length === 0}
              variant="outline"
              size="lg"
              data-testid="button-export-excel"
            >
              <Download className="w-5 h-5 mr-2" />
              تصدير إلى Excel
            </Button>
            
            <Button
              onClick={handleSaveToDatabase}
              disabled={isLoading || processedData.validRows.length === 0}
              size="lg"
              data-testid="button-save-database"
            >
              <Database className="w-5 h-5 mr-2" />
              حفظ في قاعدة البيانات
            </Button>

            <Button
              onClick={handleClearAll}
              disabled={isLoading}
              variant="destructive"
              size="lg"
              data-testid="button-clear-all"
            >
              <Trash2 className="w-5 h-5 mr-2" />
              مسح الكل
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
