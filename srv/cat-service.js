
const cds = require('@sap/cds');
const { PDFParse } = require('pdf-parse');
const sapcfAxios = require('sap-cf-axios').default;

module.exports = cds.service.impl(async function () {
    const AI_destination = sapcfAxios('SAP-AI-Core-Dest');

    const external_service = await cds.connect.to('API_PURCHASEREQ_PROCESS_SRV')
    const { A_PurchaseRequisitionHeader } = this.entities;

    this.on('READ', 'A_PurchaseRequisitionHeader', async (req) => {
        try {

            const data = await external_service.tx(req).run(req.query);
            console.log(data);
            return data;

        } catch (err) {

            console.error(err);
            return err;
        }
    })

    this.on('ExtractPdfText', async (req) => {
        try {
            var tx = cds.transaction(req);

            const { base64pdf, fileType } = req.data || {};
            if (!base64pdf || typeof base64pdf !== 'string') {
                return req.error(400, 'Please pass a valid Base64 string in base64pdf.');
            }

            const cleanBase64 = stripDataUrl(base64pdf);
            const buf = Buffer.from(cleanBase64, 'base64');
            if (!buf.length) return req.error(400, 'Invalid Base64: empty after decode.');

            // ✔ Use "data" (Buffer/Uint8Array), NOT "buffer"
            // Some builds prefer Uint8Array:
            if (fileType === 'application/pdf') {
                const parser = new PDFParse({ data: new Uint8Array(buf) });
                const result = await parser.getText();
                console.log("PDF parse result : ", result.pages[0].text);

                let extract_text = result.pages[0].text;

                // var accToken = await onGetBearerToken(tx, req);


                // var oUrl = "https://api.ai.prod.eu-central-1.aws.ml.hana.ondemand.com/v2/inference/deployments/d72e19aea6b2b634/chat/completions?api-version=2023-05-15";

                // var myHeaders = new Headers();
                // myHeaders.append('AI-Resource-Group', "default");
                // myHeaders.append('Content-Type', "application/json");
                // myHeaders.append('Authorization', accToken);

                console.log(extract_text)
                var payload = {
                    "messages": [
                        {
                            "role": "user",
                            "content": extract_text + "\n\nstart with '{' and end with '}' and give us structured json key value format data form above text for following fields InvoiceNumber : String, Vendor : String, Amount : Decimal(15,2), InvoiceDate : Date and show item details in item array, remove unwanted text that lead to invalide json structure."
                        }
                    ],
                    "max_tokens": 100,
                    "temperature": 0.0,
                    "frequency_penalty": 0,
                    "presence_penalty": 0,
                    "stop": "null"
                };

                const response = await AI_destination({
                    method: 'POST',
                    url: '/v2/inference/deployments/d72e19aea6b2b634/chat/completions?api-version=2023-05-15',
                    data: payload,
                    headers: {
                        "accept": "application/json",
                        "Content-Type": "application/json",
                        "AI-Resource-Group": "default"
                    }
                })

                if (response.status != 200) {
                    const oErrorResponse = await response.data;
                    console.log(oErrorResponse)
                    return "failed: " + oErrorResponse.error.message.value;
                } else {
                    const data = await response.data;
                    console.log("Messagae : ", data.choices[0].message.content);
                    return data;
                }
            }


        } catch (err) {
            console.error('extractPdfRuntime error:', err);
            return req.error(500, 'Failed to extract PDF text: ' + (err.message || err));
        }
    });

    function stripDataUrl(s) {
        const m = /^data:.*;base64,(.*)$/i.exec(s);
        return m ? m[1] : s;
    }




})