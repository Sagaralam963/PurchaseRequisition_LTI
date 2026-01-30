using my.bookshop as my from '../db/schema';
using { API_PURCHASEREQ_PROCESS_SRV as external}  from './external/API_PURCHASEREQ_PROCESS_SRV';


service CatalogService {
    // @readonly entity Books as projection on my.Books;
    entity A_PurchaseRequisitionHeader as projection on external.A_PurchaseRequisitionHeader;

    action ExtractPdfText(base64pdf: LargeString, fileType:String)                 returns LargeString;
}
