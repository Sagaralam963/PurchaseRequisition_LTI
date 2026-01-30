sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageBox"
], (Controller, MessageBox) => {
    "use strict";
    var pageThis;

    return Controller.extend("ns.invoice.controller.upload_document", {
        onInit() {
            pageThis = this;

            var oModel = new sap.ui.model.json.JSONModel({
                invoices: []
            });
            this.getOwnerComponent().setModel(oModel, "invoiceModel");



        },

        onFileSelected: function (oEvent) {
            var oFile = oEvent.getParameter("files")[0];
            if (oFile) {
                var reader = new FileReader();

                reader.onload = function (e) {
                    pageThis.fullBase64 = e.target.result;
                    var base64String = e.target.result.split(",")[1];
                    var mimeType = oFile.type;
                    pageThis.FileType = oFile.type;

                    if (pageThis.fullBase64 != '') {
                        pageThis.getView().byId("submit_button").setEnabled(true);
                    }

                };

                reader.readAsDataURL(oFile);
            }
        },

        onSubmit: async function (oEvent) {

            sap.ui.core.BusyIndicator.show(0);

            try {
                // let href = window.location.href.split('sap')[0];
                // let url = href + "/ExtractPdfText";

                // let payload = {
                //     "base64pdf": this.fullBase64,
                //     "fileType": pageThis.FileType
                // };

                // const response = await fetch(url, {
                //     method: "POST",
                //     headers: {
                //         "Content-Type": "application/json"
                //     },
                //     body: JSON.stringify(payload)
                // });

                // if (!response.ok) {
                //     throw new Error("Network response was not ok");
                // }

                let payload = {
                    "base64pdf": this.fullBase64,
                    "fileType": pageThis.FileType
                };


                // var oModel2 = this.getOwnerComponent().getModel(); // v4 ODataModel

                // // Unbound action syntax in V4
                // const oAction = oModel2.bindAction("/ExtractPdfText(...)");
                // oAction.setParameter("base64pdf", this.fullBase64);
                // oAction.setParameter("fileType", this.FileType || "pdf");

                // try {
                //     const res = await oAction.execute();           // returns a context or a promise
                //     const ctx = await res.getBoundContext?.() ?? res;
                //     const resultObj = ctx?.getObject?.() ?? ctx;   // CAP often returns the raw value
                //     console.log("Extracted text:", resultObj);
                // } catch (err) {
                //     console.error("Action error:", err);
                // }
////////////////////////////////////////////////////////////////////////////////////////////////////


var oModel2 = this.getOwnerComponent().getModel();

            var oContextBinding = oModel2.bindContext("/ExtractPdfText(...)");

            oContextBinding.setParameter("base64pdf", this.fullBase64);
            oContextBinding.setParameter("fileType", this.FileType);
            

            oContextBinding.execute().then(function (oResult) {
                console.log("Action result:", oResult);
                const data = oContextBinding.getBoundContext().getObject();
                data.value

            }).catch(function (oError) {
                console.error("Action failed:", oError);


            });


////////////////////////////////////////////////////////////////////////////////////////////////////
                const oData = await response.json();
                sap.ui.core.BusyIndicator.hide();
                let extracted_data = oData.choices[0].message.content;
                pageThis.extracted_data = JSON.parse(extracted_data);

                let oModel = new sap.ui.model.json.JSONModel({
                    invoices: [pageThis.extracted_data]
                });
                this.getOwnerComponent().setModel(oModel, "invoiceModel");
                this.getOwnerComponent().getModel("invoiceModel").refresh();


            } catch (err) {
                sap.ui.core.BusyIndicator.hide();
                MessageBox.information("Please try again.")
                console.error("Error: " + err.message);

                throw err; // rethrow to handle in onCallGPT
            }


        },


        onconfirm: async function (oEvent) {

            let oModel = this.getOwnerComponent().getModel("invoiceModel");
            let invoices = oModel.getProperty("/invoices");
            // Logic to confirm the invoice submission, e.g., sending it to a server or updating the UI
            console.log("Invoices confirmed:", invoices);

            sap.ui.core.BusyIndicator.show(0);

            try {
                let href = window.location.href.split('sap')[0];
                let url = href + "sap/odata/v4/catalog/Invoices";

                let payload = {
                    "InvoiceNumber": invoices[0].InvoiceNumber,
                    "Vendor": invoices[0].Vendor,
                    "Amount": invoices[0].Amount,
                    "InvoiceDate": invoices[0].InvoiceDate,
                    "FileName": this.getView().byId("fileUploader").mProperties.value,
                    "Currency_code": '$'
                };

                const response = await fetch(url, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(payload)
                });

                if (!response.ok) {
                    throw new Error("Network response was not ok");
                }

                const oData = await response.json();

                if (oData) {
                    this.getView().byId("fileUploader").setValue();
                    this.getOwnerComponent().getModel("invoiceModel").getData().invoices = [];
                    this.getOwnerComponent().getModel("invoiceModel").refresh();


                    pageThis.getView().byId("submit_button").setEnabled(false);



                }
                sap.ui.core.BusyIndicator.hide();

                MessageBox.success("Invoice posted successfully.");



            } catch (err) {
                sap.ui.core.BusyIndicator.hide();
                console.error("Error: " + err.message);

                throw err; // rethrow to handle in onCallGPT
            }
        },

        formatDate: function (val) {
            if (!val) return "";
            const d = typeof val === "string" ? new Date(val) : val;
            return sap.ui.core.format.DateFormat.getDateInstance({ pattern: "yyyy-MM-dd" }).format(d);
        },


    });
});