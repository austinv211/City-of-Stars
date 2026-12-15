import { useState } from "react";
import { Loader2, Search } from "lucide-react";
import { Button } from "@/core/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/components/ui/dialog";
import { Input } from "@/core/components/ui/input";
import { usePrices } from "@/core/context/currency";
import { Label } from "@/core/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/components/ui/tabs";
import { Textarea } from "@/core/components/ui/textarea";
import {
  useCampaignItemSearch,
  type CampaignItem,
} from "../hooks/useCampaignItemSearch";
import { BLANK_ITEM, type NewItem } from "../hooks/useInventoryActions";
import { searchEquipment, type EquipmentEntry } from "../lib/equipmentCatalog";
import { inventoryFields } from "../lib/inventoryItems";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  catalog: readonly EquipmentEntry[];
  campaignId: string | undefined;
  saving: boolean;
  onAdd: (item: NewItem) => void;
}

const fromRules = (entry: EquipmentEntry): NewItem => {
  const f = inventoryFields(entry);
  return { ...f, quantity: 1, weight: f.weight === null ? "" : String(f.weight) };
};
const fromCampaign = (item: CampaignItem): NewItem => ({
  item_name: item.item_name,
  quantity: 1,
  description: item.description ?? "",
  weight: item.weight === null ? "" : String(item.weight),
});

function AmountFields({
  form,
  setForm,
  idPrefix,
}: {
  form: NewItem;
  setForm: (f: NewItem) => void;
  idPrefix: string;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-qty`}>Quantity</Label>
        <Input
          id={`${idPrefix}-qty`}
          type="number"
          min={1}
          value={form.quantity}
          onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-weight`}>Weight (lb)</Label>
        <Input
          id={`${idPrefix}-weight`}
          type="number"
          min={0}
          step={0.25}
          value={form.weight}
          onChange={(e) => setForm({ ...form, weight: e.target.value })}
          placeholder="Optional"
        />
      </div>
    </div>
  );
}

function ResultButton({
  name,
  detail,
  onClick,
}: {
  name: string;
  detail: string | null;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="min-h-11 w-full px-3 py-2 text-left transition-colors hover:bg-accent"
      onClick={onClick}
    >
      <p className="text-sm font-medium">{name}</p>
      {detail && <p className="line-clamp-2 text-xs text-muted-foreground">{detail}</p>}
    </button>
  );
}

/** The 2024 rules' items and the campaign's own, for one search box. */
function ItemSearch({
  catalog,
  campaignId,
  onPick,
}: {
  catalog: readonly EquipmentEntry[];
  campaignId: string | undefined;
  onPick: (item: NewItem) => void;
}) {
  const [query, setQuery] = useState("");
  const campaignItems = useCampaignItemSearch(campaignId, query);
  const ruleResults = searchEquipment(catalog, query, 8);
  const prices = usePrices();
  const pick = (item: NewItem) => {
    onPick(item);
    setQuery("");
  };
  return (
    <>
      <div className="relative">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search items"
          placeholder="Search 2024 items or campaign items…"
        />
        {campaignItems.searching && (
          <Loader2 className="absolute right-3 top-2.5 h-4 w-4 animate-spin text-muted-foreground" />
        )}
      </div>
      {(ruleResults.length > 0 || campaignItems.items.length > 0) && (
        <div className="max-h-64 divide-y divide-border/30 overflow-y-auto rounded-md bg-secondary">
          {campaignItems.items.length > 0 && (
            <p className="px-3 py-1.5 text-xs font-semibold text-muted-foreground">
              Campaign items
            </p>
          )}
          {campaignItems.items.map((item) => (
            <ResultButton
              key={item.id}
              name={item.item_name}
              detail={item.description}
              onClick={() => pick(fromCampaign(item))}
            />
          ))}
          {ruleResults.length > 0 && (
            <p className="px-3 py-1.5 text-xs font-semibold text-muted-foreground">
              2024 rules
            </p>
          )}
          {ruleResults.map((entry) => (
            <ResultButton
              key={`${entry.kind}:${entry.key}`}
              name={entry.name}
              detail={prices(`${entry.summary}${entry.cost ? ` · ${entry.cost}` : ""}`)}
              onClick={() => pick(fromRules(entry))}
            />
          ))}
        </div>
      )}
    </>
  );
}

/** Add an item: search the 2024 rules and the campaign's items, or type your own. */
export function AddItemDialog({
  open,
  onOpenChange,
  catalog,
  campaignId,
  saving,
  onAdd,
}: Props) {
  const [form, setForm] = useState<NewItem>(BLANK_ITEM);
  const reset = (next: boolean) => {
    if (next) setForm(BLANK_ITEM);
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogContent className="max-h-[88vh] max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Item</DialogTitle>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <Tabs defaultValue="search">
            <TabsList className="w-full">
              <TabsTrigger value="search" className="flex-1">
                <Search className="mr-1.5 h-3 w-3" />
                Search
              </TabsTrigger>
              <TabsTrigger value="custom" className="flex-1">
                Custom
              </TabsTrigger>
            </TabsList>

            <TabsContent value="search" className="mt-3 space-y-3">
              <ItemSearch
                catalog={catalog}
                campaignId={campaignId}
                onPick={(item) => setForm(item)}
              />
              {form.item_name && (
                <div className="space-y-3 rounded-md bg-secondary p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Selected: {form.item_name}
                  </p>
                  <AmountFields form={form} setForm={setForm} idPrefix="pick" />
                </div>
              )}
            </TabsContent>

            <TabsContent value="custom" className="mt-3 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="custom-name">Item Name</Label>
                <Input
                  id="custom-name"
                  value={form.item_name}
                  onChange={(e) => setForm({ ...form, item_name: e.target.value })}
                  placeholder="e.g. Tactical Vest"
                />
              </div>
              <AmountFields form={form} setForm={setForm} idPrefix="custom" />
              <div className="space-y-1.5">
                <Label htmlFor="custom-description">Description</Label>
                <Textarea
                  id="custom-description"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Optional"
                  rows={2}
                />
              </div>
            </TabsContent>
          </Tabs>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => reset(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => onAdd(form)}
            disabled={saving || !form.item_name.trim()}
          >
            {saving ? "Adding…" : "Add Item"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
