import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { Plus, Search, Package, Loader2, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import EditMedicineDialog from '@/components/EditMedicineDialog';
import DeleteMedicineDialog from '@/components/DeleteMedicineDialog';
import BulkMedicineImport from '@/components/BulkMedicineImport';
import { formatCurrency } from '@/lib/currency';

interface Medicine {
  id: string;
  name: string;
  batch_number: string;
  barcode: string | null;
  category_id: string | null;
  quantity: number;
  purchase_price: number;
  selling_price: number;
  expiry_date: string;
  low_stock_threshold: number;
  categories?: { name: string } | null;
}

interface Category {
  id: string;
  name: string;
}

const Inventory = () => {
  const { role } = useAuth();
  const { toast } = useToast();
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit/Delete states
  const [editMedicine, setEditMedicine] = useState<Medicine | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [deleteMedicineId, setDeleteMedicineId] = useState<string | null>(null);
  const [deleteMedicineName, setDeleteMedicineName] = useState('');
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    batch_number: '',
    barcode: '',
    category_id: '',
    quantity: '',
    purchase_price: '',
    selling_price: '',
    expiry_date: '',
    low_stock_threshold: '10',
  });
  const [newCategoryName, setNewCategoryName] = useState('');

  const fetchData = async () => {
    try {
      const [medicinesRes, categoriesRes] = await Promise.all([
        supabase
          .from('medicines')
          .select('*, categories(name)')
          .order('name'),
        supabase.from('categories').select('*').order('name'),
      ]);

      if (medicinesRes.data) setMedicines(medicinesRes.data);
      if (categoriesRes.data) setCategories(categoriesRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (role !== 'admin') {
      toast({ title: 'Access Denied', description: 'Only admins can add medicines.', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);
    const { error } = await supabase.from('medicines').insert({
      name: formData.name,
      batch_number: formData.batch_number,
      barcode: formData.barcode || null,
      category_id: formData.category_id || null,
      quantity: parseInt(formData.quantity),
      purchase_price: parseFloat(formData.purchase_price),
      selling_price: parseFloat(formData.selling_price),
      expiry_date: formData.expiry_date,
      low_stock_threshold: parseInt(formData.low_stock_threshold),
    });

    setIsSubmitting(false);

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Success', description: 'Medicine added successfully.' });
      setIsDialogOpen(false);
      setFormData({
        name: '',
        batch_number: '',
        barcode: '',
        category_id: '',
        quantity: '',
        purchase_price: '',
        selling_price: '',
        expiry_date: '',
        low_stock_threshold: '10',
      });
      fetchData();
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (role !== 'admin') return;

    setIsSubmitting(true);
    const { error } = await supabase.from('categories').insert({ name: newCategoryName });
    setIsSubmitting(false);

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Success', description: 'Category added successfully.' });
      setIsCategoryDialogOpen(false);
      setNewCategoryName('');
      fetchData();
    }
  };

  const handleEditClick = (medicine: Medicine) => {
    setEditMedicine(medicine);
    setIsEditDialogOpen(true);
  };

  const handleDeleteClick = (medicine: Medicine) => {
    setDeleteMedicineId(medicine.id);
    setDeleteMedicineName(medicine.name);
    setIsDeleteDialogOpen(true);
  };

  const filteredMedicines = medicines.filter(
    (m) =>
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.batch_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.barcode && m.barcode.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const isLowStock = (med: Medicine) => med.quantity <= med.low_stock_threshold;
  const isExpiringSoon = (med: Medicine) => {
    const expiry = new Date(med.expiry_date);
    const today = new Date();
    const diffDays = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return diffDays <= 30 && diffDays > 0;
  };
  const isExpired = (med: Medicine) => new Date(med.expiry_date) < new Date();

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground lg:text-3xl">
              Inventory
            </h1>
            <p className="mt-1 text-muted-foreground">
              Manage your medicine stock
            </p>
          </div>
          {role === 'admin' && (
            <div className="flex gap-2">
              <BulkMedicineImport onImportComplete={fetchData} />
              
              <Dialog open={isCategoryDialogOpen} onOpenChange={setIsCategoryDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline">
                    <Plus className="mr-2 h-4 w-4" />
                    Category
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Category</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleAddCategory} className="space-y-4">
                    <div className="space-y-2">
                      <Label>Category Name</Label>
                      <Input
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        placeholder="e.g., Antibiotics"
                        required
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={isSubmitting}>
                      {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Add Category
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>

              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Medicine
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Add New Medicine</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleAddMedicine} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label>Medicine Name *</Label>
                        <Input
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="e.g., Paracetamol 500mg"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Batch Number *</Label>
                        <Input
                          value={formData.batch_number}
                          onChange={(e) => setFormData({ ...formData, batch_number: e.target.value })}
                          placeholder="e.g., BATCH001"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Barcode</Label>
                        <Input
                          value={formData.barcode}
                          onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                          placeholder="Scan or enter barcode"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Category</Label>
                        <Select
                          value={formData.category_id}
                          onValueChange={(value) => setFormData({ ...formData, category_id: value })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                          <SelectContent>
                            {categories.map((cat) => (
                              <SelectItem key={cat.id} value={cat.id}>
                                {cat.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Quantity *</Label>
                        <Input
                          type="number"
                          min="0"
                          value={formData.quantity}
                          onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                          placeholder="100"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Purchase Price (৳) *</Label>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={formData.purchase_price}
                          onChange={(e) => setFormData({ ...formData, purchase_price: e.target.value })}
                          placeholder="50.00"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Selling Price (৳) *</Label>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={formData.selling_price}
                          onChange={(e) => setFormData({ ...formData, selling_price: e.target.value })}
                          placeholder="65.00"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Expiry Date *</Label>
                        <Input
                          type="date"
                          value={formData.expiry_date}
                          onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Low Stock Threshold</Label>
                        <Input
                          type="number"
                          min="1"
                          value={formData.low_stock_threshold}
                          onChange={(e) => setFormData({ ...formData, low_stock_threshold: e.target.value })}
                          placeholder="10"
                        />
                      </div>
                    </div>
                    <Button type="submit" className="w-full" disabled={isSubmitting}>
                      {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Add Medicine
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          )}
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name, batch, or barcode..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Table */}
        <Card className="border-border/50">
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredMedicines.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Package className="mb-4 h-12 w-12 text-muted-foreground/50" />
                <p className="text-lg font-medium text-foreground">No medicines found</p>
                <p className="text-muted-foreground">
                  {searchQuery ? 'Try a different search term' : 'Add your first medicine to get started'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Batch</TableHead>
                      <TableHead>Barcode</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Price (৳)</TableHead>
                      <TableHead>Expiry</TableHead>
                      <TableHead>Status</TableHead>
                      {role === 'admin' && <TableHead className="text-right">Actions</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredMedicines.map((med) => (
                      <TableRow key={med.id}>
                        <TableCell className="font-medium">{med.name}</TableCell>
                        <TableCell className="text-muted-foreground">{med.batch_number}</TableCell>
                        <TableCell className="text-muted-foreground">{med.barcode || '-'}</TableCell>
                        <TableCell>{med.categories?.name || '-'}</TableCell>
                        <TableCell className="text-right">{med.quantity}</TableCell>
                        <TableCell className="text-right">{formatCurrency(Number(med.selling_price))}</TableCell>
                        <TableCell>{new Date(med.expiry_date).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {isExpired(med) && (
                              <Badge variant="destructive">Expired</Badge>
                            )}
                            {isExpiringSoon(med) && !isExpired(med) && (
                              <Badge className="bg-warning text-warning-foreground">Expiring Soon</Badge>
                            )}
                            {isLowStock(med) && (
                              <Badge variant="outline" className="border-warning text-warning">
                                Low Stock
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        {role === 'admin' && (
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleEditClick(med)}>
                                  <Pencil className="mr-2 h-4 w-4" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleDeleteClick(med)}
                                  className="text-destructive focus:text-destructive"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Edit Dialog */}
      <EditMedicineDialog
        medicine={editMedicine}
        categories={categories}
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        onSuccess={fetchData}
      />

      {/* Delete Dialog */}
      <DeleteMedicineDialog
        medicineId={deleteMedicineId}
        medicineName={deleteMedicineName}
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        onSuccess={fetchData}
      />
    </DashboardLayout>
  );
};

export default Inventory;
