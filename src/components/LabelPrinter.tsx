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
      <div ref={ref} className="space-y-4">
        {items.map((item, index) => (
          <div
            key={index}
            className="bg-white p-3 text-black border-2 border-dashed border-gray-400"
            style={{
              width: '50mm',
              height: '25mm',
              fontFamily: 'Arial, sans-serif',
              fontSize: '9px',
            }}
          >
            <div className="flex flex-col h-full justify-between">
              <div>
                <p className="font-bold text-[10px] truncate">{item.name}</p>
                {patientName && (
                  <p className="text-[8px] text-gray-600">Patient: {patientName}</p>
                )}
              </div>
              <div className="border-t border-gray-300 pt-1 mt-1">
                <p className="font-bold text-[10px]">{item.dosage_instructions || 'As directed'}</p>
              </div>
              <div className="flex justify-between text-[7px] text-gray-500">
                <span>{pharmacyName}</span>
                <span>{format(date, 'dd/MM/yy')}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }
);

LabelPrinter.displayName = 'LabelPrinter';

export default LabelPrinter;
