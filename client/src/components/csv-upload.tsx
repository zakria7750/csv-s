import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Upload, FileText, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface ProcessedCsvData {
  validRows: any[];
  invalidRows: any[];
  totalRows: number;
}

interface CsvUploadProps {
  onFileProcessed: (data: ProcessedCsvData) => void;
}

export function CsvUpload({ onFileProcessed }: CsvUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const { toast } = useToast();

  const processFile = async (file: File) => {
    setIsUploading(true);
    setUploadProgress(0);

    try {
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      const formData = new FormData();
      formData.append("csvFile", file);

      const response = await fetch("/api/csv/upload", {
        method: "POST",
        body: formData,
      });

      clearInterval(progressInterval);
      setUploadProgress(100);

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Upload failed");
      }

      const data = await response.json();
      onFileProcessed(data);

      toast({
        title: "Upload Successful",
        description: `Processed ${data.totalRows} rows. ${data.validRows.length} valid, ${data.invalidRows.length} errors.`,
      });
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Upload Failed",
        description: error instanceof Error ? error.message : "Failed to process CSV file",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      setTimeout(() => setUploadProgress(0), 2000);
    }
  };

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      if (file.type !== "text/csv" && !file.name.endsWith(".csv")) {
        toast({
          title: "Invalid File Type",
          description: "Please upload a CSV file",
          variant: "destructive",
        });
        return;
      }

      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        toast({
          title: "File Too Large",
          description: "File size must be less than 10MB",
          variant: "destructive",
        });
        return;
      }

      processFile(file);
    }
  }, [toast]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "text/csv": [".csv"],
    },
    multiple: false,
    disabled: isUploading,
  });

  return (
    <Card>
      <CardContent className="p-8">
        <div
          {...getRootProps()}
          className={cn(
            "border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-all duration-200",
            isDragActive ? "border-primary bg-accent" : "border-border",
            isUploading && "cursor-not-allowed opacity-50"
          )}
          data-testid="file-upload-area"
        >
          <input {...getInputProps()} data-testid="input-file" />
          
          {isUploading ? (
            <div className="space-y-4">
              <div className="animate-pulse">
                <FileText className="mx-auto h-12 w-12 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">Processing file...</h3>
              <p className="text-muted-foreground">Please wait while we validate your data</p>
              <div className="max-w-xs mx-auto">
                <Progress value={uploadProgress} className="h-2" data-testid="progress-upload" />
                <p className="text-sm text-muted-foreground mt-2">{uploadProgress}%</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="text-lg font-semibold text-foreground">
                {isDragActive ? "Drop your CSV file here" : "Drop your CSV file here"}
              </h3>
              <p className="text-muted-foreground">or click to browse files</p>
              <p className="text-sm text-muted-foreground">Supports files up to 10MB</p>
            </div>
          )}
        </div>
        
        {!isUploading && (
          <div className="mt-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              <span>Expected columns: Name, Email, TimeSpent, PhoneNumber</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
