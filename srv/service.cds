using { Materialcreation as my } from '../db/schema.cds';

@path: '/service/materialcreation'
// @requires: 'any'
service materialcreationSrv {
@odata.draft.enabled
    entity Materials as projection on my.Materials;

    entity MaterialRequests as projection on my.MaterialRequests;
    action createMaterial(
        prompt : String
    ) returns String;
    action approveMaterial(ID : UUID) returns String;

    action rejectMaterial(ID : UUID, reason: String) returns String;
  
 }