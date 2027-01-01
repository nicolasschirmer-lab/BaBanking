const groups=Object.freeze({
 configuration:['INVALID_CLIENT','INVALID_SOURCE','INVALID_TRANSPORT','INVALID_ARCHIVE_READER','MISSING_EXPECTED_COMMIT','MISSING_EXPECTED_COMMIT_RESOLVER','TRANSPORT_UNAVAILABLE'],
 security:['FORBIDDEN_TARGET','FORBIDDEN','PERMISSION_CHANGED','UNTRUSTED_ARCHIVE_HOST','INVALID_SCOPE','COMMIT_CONFLICT'],
 evidence:['LEGACY_ATTEMPT_UNVERIFIED','AMBIGUOUS_RECEIPTS','AMBIGUOUS_ARTIFACT','INVALID_ARTIFACT','INVALID_RECEIPT_ZIP','INVALID_RECEIPT','INVALID_RECEIPT_SIZE','ARCHIVE_TOO_LARGE','INCOMPLETE_RUN_SEARCH','INCOMPLETE_ARTIFACT_LIST'],
 external:['GITHUB_DISPATCH_FAILED','GITHUB_READ_FAILED','ARCHIVE_DOWNLOAD_FAILED','SUBMISSION_UNCERTAIN']
});
export function classifyMaestroError(error){
 const candidate=typeof error==='string'?error:error?.message;
 for(const [category,codes] of Object.entries(groups))if(codes.includes(candidate))return Object.freeze({code:candidate,category,automaticRetry:false});
 return Object.freeze({code:'UNCLASSIFIED_ERROR',category:'unknown',automaticRetry:false});
}
