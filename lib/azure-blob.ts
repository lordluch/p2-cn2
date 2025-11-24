import { BlobServiceClient, ContainerClient, BlobItem } from '@azure/storage-blob';

export interface AzureBlobFile {
  name: string;
  size: number;
  lastModified: Date;
  path: string;
}

let blobServiceClient: BlobServiceClient | null = null;
let containerClient: ContainerClient | null = null;

function getBlobServiceClient(): BlobServiceClient {
  if (!blobServiceClient) {
    const connectionString = process.env.AZURE_CONNECTION_STRING;
    
    if (!connectionString) {
      throw new Error('AZURE_CONNECTION_STRING não configurada');
    }

    blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);
  }

  return blobServiceClient;
}

async function getContainerClient(): Promise<ContainerClient> {
  if (!containerClient) {
    const containerName = process.env.AZURE_CONTAINER_NAME || 'aluno-lucas-christian-freitas-de-oliveira';
    const serviceClient = getBlobServiceClient();
    
    containerClient = serviceClient.getContainerClient(containerName);
    
    const exists = await containerClient.exists();
    if (!exists) {
      await containerClient.create();
      console.log('Container criado com sucesso');
    }
  }

  return containerClient;
}

export async function listAllBlobs(): Promise<AzureBlobFile[]> {
  try {
    const container = await getContainerClient();
    const files: AzureBlobFile[] = [];

    for await (const blob of container.listBlobsFlat()) {
      files.push({
        name: blob.name.split('/').pop() || blob.name,
        size: blob.properties.contentLength || 0,
        lastModified: blob.properties.lastModified || new Date(),
        path: blob.name,
      });
    }

    return files;
  } catch (error: any) {
    console.error('Erro ao listar arquivos do Azure:', error.message);
    throw error;
  }
}

export async function uploadBlob(
  blobName: string,
  data: Buffer,
  contentType?: string
): Promise<void> {
  try {
    const container = await getContainerClient();
    const blockBlobClient = container.getBlockBlobClient(blobName);

    await blockBlobClient.upload(data, data.length, {
      blobHTTPHeaders: {
        blobContentType: contentType || 'application/octet-stream',
      },
    });
  } catch (error: any) {
    console.error(`Erro ao enviar arquivo ${blobName}:`, error.message);
    throw error;
  }
}

