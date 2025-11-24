import { google } from 'googleapis';

const drive = google.drive('v3');

export interface GoogleDriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  path: string;
  isFolder: boolean;
}

function getDriveClient() {
  const apiKey = process.env.GOOGLE_DRIVE_API_KEY;
  
  if (!apiKey) {
    throw new Error('GOOGLE_DRIVE_API_KEY não configurada');
  }

  return google.drive({
    version: 'v3',
    auth: apiKey,
  });
}

async function listFilesRecursively(
  driveClient: any,
  folderId: string = 'root',
  currentPath: string = '',
  allFiles: GoogleDriveFile[] = []
): Promise<GoogleDriveFile[]> {
  try {
    const query = `'${folderId}' in parents and trashed=false`;
    
    const response = await driveClient.files.list({
      q: query,
      fields: 'files(id, name, mimeType, size)',
      pageSize: 1000,
    });

    if (!response.data.files) {
      return allFiles;
    }

    for (const file of response.data.files) {
      const filePath = currentPath ? `${currentPath}/${file.name}` : file.name;
      const isFolder = file.mimeType === 'application/vnd.google-apps.folder';

      if (isFolder) {
        await listFilesRecursively(driveClient, file.id!, filePath, allFiles);
      } else {
        allFiles.push({
          id: file.id!,
          name: file.name!,
          mimeType: file.mimeType!,
          size: file.size || '0',
          path: filePath,
          isFolder: false,
        });
      }
    }

    return allFiles;
  } catch (error: any) {
    console.error('Erro ao listar arquivos:', error.message);
    throw error;
  }
}

export async function listAllFiles(folderId?: string): Promise<GoogleDriveFile[]> {
  const driveClient = getDriveClient();
  const startFolderId = folderId || process.env.GOOGLE_DRIVE_FOLDER_ID || 'root';
  const files = await listFilesRecursively(driveClient, startFolderId);
  return files;
}

export async function downloadFile(fileId: string): Promise<Buffer> {
  const driveClient = getDriveClient();

  try {
    const response = await driveClient.files.get(
      {
        fileId: fileId,
        alt: 'media',
      },
      {
        responseType: 'arraybuffer',
      }
    );

    return Buffer.from(response.data as ArrayBuffer);
  } catch (error: any) {
    console.error('Erro ao baixar arquivo:', error.message);
    throw error;
  }
}

