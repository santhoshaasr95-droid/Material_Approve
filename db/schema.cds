namespace Materialcreation;
using { cuid, managed } from '@sap/cds/common';

// @assert.unique: { material: [material] , deliveringPlant: [deliveringPlant] }
entity Materials : cuid, managed {
  materialType: String(50);
  material: String(100) @mandatory;
  oldMaterial: String(100);
  description: String(500);
  materialGroup: String(50);
  prodHierarchy: String(100);
  division: String(50);
  baseUnitOfMeasure: String(10);
  numerator: Integer;
  length: Decimal(10,2);
  width: Decimal(10,2);
  height: Decimal(10,2);
  grossWeight: Decimal(10,2);
  netWeight: Decimal(10,2);
  eanUpc: String(50);
  eanCategory: String(50);
  deliveringPlant: String(50);
  minOrderQty: Integer;
  roundingProfile: String(50);
  materialPriceGroup: String(50);
  availabilityCheck: String(50);
  serialNoProfile: String(50);
  commodityCode: String(50);
  countryOfOrigin: String(50);
  spMatlStatus: String(50);
  abcIndicator: String(10);
  mrpType: String(50);
  reorderPoint: Integer;
  lotSizingProcedure: String(50);
  minimumLotSize: Integer;
  roundingValue: Decimal(10,2);
  procurementType: String(50);
  plannedDeliveryTime: Integer;
  safetyStock: Integer;
  prodnSupervisor: String(100);
  prodSchedProfile: String(50);
  inhseProdTime: Integer;
  valuationClass: String(50);
  periodicUnitPrice: Decimal(10,2);
  deleteindicator: String(1);
}

entity MaterialRequests {
    key ID           : UUID;
    material         : String(40);
    materialType     : String(10);
    description      : String(100);
    deliveringPlant  : String(4);
    requestedBy      : String(100);
    requesterEmail   : String(100);
    requestedOn      : DateTime;
    status           : String(20);   // Pending, Approved, Rejected
    approverEmail    : String(100);
    approvalToken    : String(64);
    rejectReason     : String(500);
}

