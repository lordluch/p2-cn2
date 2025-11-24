'use client';

import { useState, useEffect } from 'react';

interface GoogleDriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  path: string;
  isFolder: boolean;
}

interface AzureBlobFile {
  name: string;
  size: number;
  lastModified: Date;
  path: string;
}

export default function Home() {
  const [googleFiles, setGoogleFiles] = useState<GoogleDriveFile[]>([]);
  const [azureFiles, setAzureFiles] = useState<AzureBlobFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [loadingAzure, setLoadingAzure] = useState(false);

  const loadGoogleFiles = async () => {
    setLoadingGoogle(true);
    try {
      const response = await fetch('/api/google-drive/list');
      const data = await response.json();
      if (response.ok) {
        setGoogleFiles(data.files || []);
      } else {
        console.error('Erro ao carregar arquivos do Google Drive:', data.error);
      }
    } catch (error) {
      console.error('Erro ao carregar arquivos do Google Drive:', error);
    } finally {
      setLoadingGoogle(false);
    }
  };

  const loadAzureFiles = async () => {
    setLoadingAzure(true);
    try {
      const response = await fetch('/api/azure-blob/list');
      const data = await response.json();
      if (response.ok) {
        setAzureFiles(data.files || []);
      } else {
        console.error('Erro ao carregar arquivos do Azure:', data.error);
      }
    } catch (error) {
      console.error('Erro ao carregar arquivos do Azure:', error);
    } finally {
      setLoadingAzure(false);
    }
  };

  useEffect(() => {
    loadGoogleFiles();
    loadAzureFiles();
  }, []);

  const handleSync = async () => {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const response = await fetch('/api/sync', {
        method: 'POST',
      });
      const data = await response.json();
      
      if (response.ok) {
        setSyncMessage(
          `Sincronização concluída! Sucessos: ${data.summary.success}, Erros: ${data.summary.errors}`
        );
        await loadAzureFiles();
      } else {
        setSyncMessage(`Erro: ${data.error}`);
      }
    } catch (error: any) {
      setSyncMessage(`Erro: ${error.message}`);
    } finally {
      setSyncing(false);
    }
  };

  const formatFileSize = (bytes: string | number | undefined): string => {
    if (!bytes) return '0 B';
    const size = typeof bytes === 'string' ? parseInt(bytes) : bytes;
    if (size === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(size) / Math.log(k));
    return Math.round(size / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-8 text-gray-800">
          Sincronização Google Drive → Azure Blob Storage
        </h1>

        <div className="mb-6 flex justify-center">
          <button
            onClick={handleSync}
            disabled={syncing || loadingGoogle || loadingAzure}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold py-3 px-8 rounded-lg shadow-lg transition-colors duration-200 flex items-center gap-2"
          >
            {syncing ? (
              <>
                <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Sincronizando...
              </>
            ) : (
              'Sincronizar Arquivos'
            )}
          </button>
        </div>

        {syncMessage && (
          <div className={`mb-6 p-4 rounded-lg text-center ${
            syncMessage.includes('Erro') 
              ? 'bg-red-100 text-red-800' 
              : 'bg-green-100 text-green-800'
          }`}>
            {syncMessage}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-800">Google Drive</h2>
              <button
                onClick={loadGoogleFiles}
                disabled={loadingGoogle}
                className="text-blue-600 hover:text-blue-800 text-sm font-medium"
              >
                {loadingGoogle ? 'Carregando...' : 'Atualizar'}
              </button>
            </div>
            <div className="border-t pt-4">
              {loadingGoogle ? (
                <div className="text-center py-8 text-gray-500">Carregando...</div>
              ) : googleFiles.length === 0 ? (
                <div className="text-center py-8 text-gray-500">Nenhum arquivo encontrado</div>
              ) : (
                <div className="max-h-96 overflow-y-auto space-y-2">
                  {googleFiles.map((file, index) => (
                    <div
                      key={`${file.id}-${index}`}
                      className="p-3 bg-gray-50 rounded border border-gray-200 hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex items-start gap-2">
                        <span className="text-gray-600 mt-1">
                          {file.isFolder ? '📁' : '📄'}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-gray-800 truncate">
                            {file.name}
                          </div>
                          <div className="text-xs text-gray-500 mt-1">
                            {file.path}
                          </div>
                          <div className="text-xs text-gray-400 mt-1">
                            {formatFileSize(file.size)}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="mt-4 text-sm text-gray-600">
              Total: {googleFiles.length} arquivo(s)
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-800">Azure Blob Storage</h2>
              <button
                onClick={loadAzureFiles}
                disabled={loadingAzure}
                className="text-blue-600 hover:text-blue-800 text-sm font-medium"
              >
                {loadingAzure ? 'Carregando...' : 'Atualizar'}
              </button>
            </div>
            <div className="border-t pt-4">
              {loadingAzure ? (
                <div className="text-center py-8 text-gray-500">Carregando...</div>
              ) : azureFiles.length === 0 ? (
                <div className="text-center py-8 text-gray-500">Nenhum arquivo encontrado</div>
              ) : (
                <div className="max-h-96 overflow-y-auto space-y-2">
                  {azureFiles.map((file, index) => (
                    <div
                      key={`${file.path}-${index}`}
                      className="p-3 bg-gray-50 rounded border border-gray-200 hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex items-start gap-2">
                        <span className="text-gray-600 mt-1">📄</span>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-gray-800 truncate">
                            {file.name}
                          </div>
                          <div className="text-xs text-gray-500 mt-1">
                            {file.path}
                          </div>
                          <div className="text-xs text-gray-400 mt-1">
                            {formatFileSize(file.size)}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="mt-4 text-sm text-gray-600">
              Total: {azureFiles.length} arquivo(s)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

