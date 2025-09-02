import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { EditRowDialog } from "./edit-row-dialog";
import { CheckCircle, AlertCircle, AlertTriangle, Edit, Trash2, Filter } from "lucide-react";
import { cn } from "@/lib/utils";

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

interface DataTableProps {
  data: ProcessedCsvData;
  onRowUpdate: (rowIndex: number, updatedData: any) => void;
  onRowDelete: (rowIndex: number) => void;
}

export function DataTable({ data, onRowUpdate, onRowDelete }: DataTableProps) {
  const [editingRow, setEditingRow] = useState<ProcessedRow | null>(null);
  const [filter, setFilter] = useState<"all" | "valid" | "invalid">("all");
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;

  const allRows = [...data.validRows, ...data.invalidRows].sort((a, b) => a.rowIndex - b.rowIndex);
  
  const filteredRows = allRows.filter(row => {
    if (filter === "valid") return row.isValid;
    if (filter === "invalid") return !row.isValid;
    return true;
  });

  const totalPages = Math.ceil(filteredRows.length / rowsPerPage);
  const startIndex = (currentPage - 1) * rowsPerPage;
  const paginatedRows = filteredRows.slice(startIndex, startIndex + rowsPerPage);

  const getStatusBadge = (row: ProcessedRow) => {
    if (row.isValid) {
      return <Badge className="bg-green-100 text-green-800 hover:bg-green-100" data-testid={`badge-valid-${row.rowIndex}`}>صحيح</Badge>;
    }
    
    // Check if it's a warning (high time spent value)
    if (row.data.timeSpent && parseInt(row.data.timeSpent) > 500) {
      return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100" data-testid={`badge-warning-${row.rowIndex}`}>تحذير</Badge>;
    }
    
    return <Badge variant="destructive" data-testid={`badge-error-${row.rowIndex}`}>خطأ</Badge>;
  };

  const getRowClassName = (row: ProcessedRow) => {
    if (row.isValid) {
      return "bg-green-50 hover:bg-green-100 dark:bg-green-950 dark:hover:bg-green-900";
    }
    
    if (row.data.timeSpent && parseInt(row.data.timeSpent) > 500) {
      return "bg-yellow-50 hover:bg-yellow-100 dark:bg-yellow-950 dark:hover:bg-yellow-900";
    }
    
    return "bg-red-50 hover:bg-red-100 dark:bg-red-950 dark:hover:bg-red-900";
  };

  const renderCellContent = (row: ProcessedRow, field: string) => {
    const value = row.data[field];
    const hasError = row.errors.some(error => error.toLowerCase().includes(field.toLowerCase()));

    if (!row.isValid && hasError) {
      return (
        <div className="space-y-1">
          <Input
            value={value || ""}
            readOnly
            className={cn(
              "border-red-300 text-sm",
              !value && "placeholder:text-red-400"
            )}
            placeholder={!value ? `أدخل ${field === 'name' ? 'الاسم' : field === 'email' ? 'البريد الإلكتروني' : field === 'timeSpent' ? 'الوقت المستغرق' : 'رقم الهاتف'}` : undefined}
            data-testid={`input-error-${field}-${row.rowIndex}`}
          />
          <p className="text-xs text-red-600">
            {row.errors.find(error => error.toLowerCase().includes(field.toLowerCase()))?.split(': ')[1]}
          </p>
        </div>
      );
    }

    return (
      <span className="text-sm text-foreground" data-testid={`text-${field}-${row.rowIndex}`}>
        {value || ""}
      </span>
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">نتائج التحقق من البيانات</CardTitle>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setFilter(filter === "all" ? "valid" : filter === "valid" ? "invalid" : "all")}
              data-testid="button-filter"
            >
              <Filter className="w-4 h-4 mr-2" />
              {filter === "all" ? "الكل" : filter === "valid" ? "صحيح" : "أخطاء"}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">الصف</TableHead>
                <TableHead className="w-20">الحالة</TableHead>
                <TableHead>الاسم</TableHead>
                <TableHead>البريد الإلكتروني</TableHead>
                <TableHead>الوقت المستغرق</TableHead>
                <TableHead>رقم الهاتف</TableHead>
                <TableHead className="w-20">الإجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedRows.map((row) => (
                <TableRow
                  key={row.rowIndex}
                  className={getRowClassName(row)}
                  data-testid={`row-${row.rowIndex}`}
                >
                  <TableCell className="text-sm text-muted-foreground">
                    {row.rowIndex}
                  </TableCell>
                  <TableCell>{getStatusBadge(row)}</TableCell>
                  <TableCell>{renderCellContent(row, "name")}</TableCell>
                  <TableCell>{renderCellContent(row, "email")}</TableCell>
                  <TableCell>{renderCellContent(row, "timeSpent")}</TableCell>
                  <TableCell>{renderCellContent(row, "phoneNumber")}</TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingRow(row)}
                        data-testid={`button-edit-${row.rowIndex}`}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onRowDelete(row.rowIndex)}
                        className="text-red-600 hover:text-red-700"
                        data-testid={`button-delete-${row.rowIndex}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4">
            <div className="text-sm text-muted-foreground">
              عرض {startIndex + 1} إلى {Math.min(startIndex + rowsPerPage, filteredRows.length)} من أصل {filteredRows.length} نتيجة
            </div>
            <div className="flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                data-testid="button-prev-page"
              >
                السابق
              </Button>
              <span className="px-3 py-1 text-sm border rounded">
                {currentPage} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                data-testid="button-next-page"
              >
                التالي
              </Button>
            </div>
          </div>
        )}
      </CardContent>

      {editingRow && (
        <EditRowDialog
          row={editingRow}
          open={!!editingRow}
          onClose={() => setEditingRow(null)}
          onSave={(updatedData) => {
            onRowUpdate(editingRow.rowIndex, updatedData);
            setEditingRow(null);
          }}
        />
      )}
    </Card>
  );
}
