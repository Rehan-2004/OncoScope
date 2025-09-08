import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { MriScan } from "@shared/schema";

interface MriUploadProps {
  scans: MriScan[] | undefined;
  isLoading: boolean;
}

export default function MriUpload({ scans, isLoading }: MriUploadProps) {
  const [showUpload, setShowUpload] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('mriFile', file);

      const response = await fetch('/api/mri-scans/upload', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Upload Successful",
        description: "Your MRI scan has been uploaded and is being analyzed.",
      });
      setShowUpload(false);
      setUploadProgress(0);
      queryClient.invalidateQueries({ queryKey: ["/api/mri-scans"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
    },
    onError: (error) => {
      toast({
        title: "Upload Failed",
        description: "Failed to upload MRI scan. Please try again.",
        variant: "destructive",
      });
      console.error("Upload error:", error);
      setUploadProgress(0);
    },
  });

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = /\.(dcm|jpg|jpeg|png)$/i;
    if (!allowedTypes.test(file.name)) {
      toast({
        title: "Invalid File Type",
        description: "Please upload a DICOM, JPEG, or PNG file.",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (50MB)
    if (file.size > 50 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Please upload a file smaller than 50MB.",
        variant: "destructive",
      });
      return;
    }

    // Simulate upload progress
    setUploadProgress(0);
    const progressInterval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return 90;
        }
        return prev + 10;
      });
    }, 200);

    uploadMutation.mutate(file);
  };

  const formatScanDate = (date: string | Date | null) => {
    if (!date) return 'Unknown date';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getGradeColor = (grade: string | null) => {
    if (!grade) return "bg-gray-100 text-gray-800";
    
    switch (grade) {
      case "Grade I":
        return "bg-green-100 text-green-800";
      case "Grade II":
        return "bg-blue-100 text-blue-800";
      case "Grade III":
        return "bg-orange-100 text-orange-800";
      case "Grade IV":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-semibold text-foreground">MRI Scan Analysis</h3>
          <Button
            onClick={() => setShowUpload(!showUpload)}
            data-testid="button-new-scan"
          >
            <i className="fas fa-plus mr-2"></i>New Scan
          </Button>
        </div>

        {/* Upload Interface */}
        {showUpload && (
          <div className="mb-6 p-4 border-2 border-dashed border-border rounded-lg bg-muted/50">
            <div className="text-center">
              <i className="fas fa-cloud-upload-alt text-4xl text-muted-foreground mb-4"></i>
              <p className="text-lg font-medium text-foreground mb-2">Upload MRI Scan</p>
              <p className="text-sm text-muted-foreground mb-4">
                Supported formats: DICOM, JPEG, PNG (Max 50MB)
              </p>
              
              {uploadMutation.isPending && (
                <div className="mb-4">
                  <div className="w-full bg-muted rounded-full h-2">
                    <div
                      className="bg-primary h-2 rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">
                    Uploading... {uploadProgress}%
                  </p>
                </div>
              )}
              
              <input
                type="file"
                id="mriFile"
                className="hidden"
                accept=".dcm,.jpg,.jpeg,.png"
                onChange={handleFileUpload}
                disabled={uploadMutation.isPending}
                data-testid="input-mri-file"
              />
              <Button
                onClick={() => document.getElementById('mriFile')?.click()}
                variant="secondary"
                disabled={uploadMutation.isPending}
                data-testid="button-choose-file"
              >
                Choose File
              </Button>
            </div>
          </div>
        )}

        {/* Recent Scans */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Loading scans...</p>
            </div>
          ) : scans && scans.length > 0 ? (
            scans.map((scan) => (
              <div
                key={scan.id}
                className="flex items-center justify-between p-4 bg-muted/50 rounded-lg border border-border"
                data-testid={`scan-${scan.id}`}
              >
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                    <i className="fas fa-brain text-primary"></i>
                  </div>
                  <div>
                    <p className="font-medium text-foreground" data-testid={`scan-name-${scan.id}`}>
                      {scan.fileName}
                    </p>
                    <p className="text-sm text-muted-foreground" data-testid={`scan-date-${scan.id}`}>
                      {formatScanDate(scan.scanDate)}
                    </p>
                    <div className="flex items-center space-x-2 mt-1">
                      {scan.tumorType && scan.tumorGrade ? (
                        <>
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getGradeColor(scan.tumorGrade)}`}
                            data-testid={`scan-grade-${scan.id}`}
                          >
                            {scan.tumorGrade} {scan.tumorType}
                          </span>
                          {scan.tumorSize && (
                            <span className="text-xs text-muted-foreground" data-testid={`scan-size-${scan.id}`}>
                              {scan.tumorSize}cm
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                          {scan.analysisComplete ? "Analysis Complete" : "Analyzing..."}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    className="text-primary hover:text-primary/80 p-2"
                    data-testid={`button-view-${scan.id}`}
                  >
                    <i className="fas fa-eye"></i>
                  </button>
                  <button
                    className="text-muted-foreground hover:text-foreground p-2"
                    data-testid={`button-download-${scan.id}`}
                  >
                    <i className="fas fa-download"></i>
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8">
              <i className="fas fa-file-medical text-4xl text-muted-foreground mb-4"></i>
              <p className="text-foreground font-medium mb-2">No Scans Yet</p>
              <p className="text-sm text-muted-foreground">
                Upload your first MRI scan to get started with AI analysis
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
