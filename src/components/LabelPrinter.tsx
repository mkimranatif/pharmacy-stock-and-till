import { forwardRef } from 'react';
import { format } from 'date-fns';

interface LabelItem {
  name: string;
  dosage_instructions: string;
  quantity: number;
}

interface LabelPrinterProps {
  items: LabelItem[];
  patientName?: string;
  pharmacyName?: string;
  date: Date;
}

const LabelPrinter = forwardRef<HTMLDivElement, LabelPrinterProps>(
  ({ items, patientName, pharmacyName = 'PHARMACY', date }, ref) => {
    return (
      <div ref={ref}>
        {items.map((item, index) => (
          <div
            key={index}
            className="label"
            style={{
              width: '50mm',
              padding: '8px',
              marginBottom: '10px',
              border: '1px solid #333',
              fontFamily: 'Arial, sans-serif',
              fontSize: '10px',
              pageBreakInside: 'avoid',
              backgroundColor: 'white',
              color: 'black',
            }}
          >
            <div className="pharmacy-name" style={{ fontWeight: 'bold', fontSize: '11px', marginBottom: '4px' }}>
              {pharmacyName}
            </div>
            <div className="medicine-name" style={{ fontWeight: 'bold', fontSize: '12px', margin: '4px 0' }}>
              {item.name}
            </div>
            <div className="dosage" style={{ margin: '4px 0', fontSize: '10px', borderTop: '1px solid #ccc', paddingTop: '4px' }}>
              <strong>Dosage:</strong> {item.dosage_instructions || 'As directed'}
            </div>
            {patientName && (
              <div className="patient" style={{ fontSize: '9px', marginTop: '6px' }}>
                Patient: {patientName}
              </div>
            )}
            <div className="date" style={{ fontSize: '8px', color: '#666', marginTop: '4px' }}>
              Date: {format(date, 'dd/MM/yyyy')}
            </div>
          </div>
        ))}
      </div>
    );
  }
);

LabelPrinter.displayName = 'LabelPrinter';

export default LabelPrinter;
