import React from "react";
import {
  Page,
  Text,
  View,
  Document,
  StyleSheet,
  PDFDownloadLink,
} from "@react-pdf/renderer";

interface InvoiceProps {
  tenantName: string;
  propertyTitle: string;
  amount: number;
  date: string;
  referenceId: string;
}

// Styles for PDF
const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontSize: 12,
  },
  section: {
    marginBottom: 10,
  },
  title: {
    fontSize: 18,
    marginBottom: 20,
    textAlign: "center",
  },
  bold: {
    fontWeight: "bold",
  },
});

// Invoice PDF Document
const InvoicePDF: React.FC<InvoiceProps> = ({
  tenantName,
  propertyTitle,
  amount,
  date,
  referenceId,
}) => (
  <Document>
    <Page style={styles.page}>
      <Text style={styles.title}>Rental Invoice</Text>

      <View style={styles.section}>
        <Text>
          Tenant Name: <Text style={styles.bold}>{tenantName}</Text>
        </Text>
        <Text>
          Property: <Text style={styles.bold}>{propertyTitle}</Text>
        </Text>
        <Text>
          Amount Paid: <Text style={styles.bold}>${amount}</Text>
        </Text>
        <Text>
          Date: <Text style={styles.bold}>{date}</Text>
        </Text>
        <Text>
          Payment Ref: <Text style={styles.bold}>{referenceId}</Text>
        </Text>
      </View>

      <Text>Thank you for your payment!</Text>
    </Page>
  </Document>
);

// PDF Download Button
const InvoiceDownload: React.FC<InvoiceProps> = (props) => {
  return (
    <div className="mt-4">
      <PDFDownloadLink
        document={<InvoicePDF {...props} />}
        fileName={`invoice-${props.referenceId}.pdf`}
        className="inline-block bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
      >
        {({ loading }) =>
          loading ? "Generating Invoice..." : "Download Invoice"
        }
      </PDFDownloadLink>
    </div>
  );
};

export default InvoiceDownload;
