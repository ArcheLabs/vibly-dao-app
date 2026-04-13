import { getBlockScanUrl } from "@/lib/utils";
import { ArrowTopRightOnSquareIcon } from "@heroicons/react/20/solid";
import { cn } from "@/lib/utils";

function isValidTxHash(hash: string | undefined | null): hash is string {
  return !!hash && /^0x[0-9a-fA-F]{64}$/.test(hash);
}

export default function BlockScanUrls({
  hash1,
  hash2,
  className,
  isEas,
}: {
  hash1: string | undefined | null;
  hash2?: string | undefined | null;
  className?: string | undefined;
  isEas?: boolean;
}) {
  const validHash1 = isEas ? hash1 : isValidTxHash(hash1) ? hash1 : null;
  const validHash2 = isEas ? hash2 : isValidTxHash(hash2) ? hash2 : null;

  if (!validHash1 && !validHash2) {
    return null;
  }

  return (
    <div className={cn("pt-4 text-xs text-secondary", className)}>
      {validHash2 && validHash1 ? (
        <div className="flex items-center">
          <a
            href={getBlockScanUrl(validHash1, isEas)}
            target="_blank"
            rel="noreferrer noopener"
            className="flex items-center justify-center hover:underline"
          >
            <p>View transaction 1</p>
            <ArrowTopRightOnSquareIcon className="w-4 h-4 ml-2" />
          </a>
          <a
            href={getBlockScanUrl(validHash2, isEas)}
            target="_blank"
            rel="noreferrer noopener"
            className="flex items-center justify-center hover:underline"
          >
            <p>View transaction 2</p>
            <ArrowTopRightOnSquareIcon className="w-4 h-4 ml-2" />
          </a>
        </div>
      ) : (
        <a
          href={getBlockScanUrl(validHash1 || validHash2 || "", isEas)}
          target="_blank"
          rel="noreferrer noopener"
          className="flex flex-row items-center w-full hover:underline"
        >
          <p>View transaction on block explorer</p>
          <ArrowTopRightOnSquareIcon className="w-4 h-4 ml-2" />
        </a>
      )}
    </div>
  );
}
