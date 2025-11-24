import { NextResponse } from 'next/server';
import { listAllFiles, downloadFile } from '@/lib/google-drive';
import { uploadBlob } from '@/lib/azure-blob';

export async function POST() {
  try {
    console.log('Iniciando sincronização...');
    
    const googleFiles = await listAllFiles();
    console.log(`Total de arquivos encontrados no Google Drive: ${googleFiles.length}`);

    const results = {
      success: 0,
      errors: 0,
      details: [] as Array<{ file: string; status: string; error?: string }>,
    };

    for (const file of googleFiles) {
      try {
        console.log(`Processando: ${file.path}`);
        
        const fileData = await downloadFile(file.id);
        await uploadBlob(file.path, fileData, file.mimeType);
        
        results.success++;
        results.details.push({
          file: file.path,
          status: 'success',
        });
        
        console.log(`✓ ${file.path} sincronizado com sucesso`);
      } catch (error: any) {
        results.errors++;
        const errorMessage = error.message || 'Erro desconhecido';
        results.details.push({
          file: file.path,
          status: 'error',
          error: errorMessage,
        });
        
        console.error(`✗ Erro ao sincronizar ${file.path}:`, errorMessage);
      }
    }

    console.log(`Sincronização concluída. Sucessos: ${results.success}, Erros: ${results.errors}`);

    return NextResponse.json({
      message: 'Sincronização concluída',
      summary: {
        total: googleFiles.length,
        success: results.success,
        errors: results.errors,
      },
      details: results.details,
    });
  } catch (error: any) {
    console.error('Error during sync:', error);
    return NextResponse.json(
      { error: error.message || 'Erro durante a sincronização' },
      { status: 500 }
    );
  }
}

