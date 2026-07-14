using { Materialcreation as my } from '../db/schema.cds';

@path: '/service/materialcreation'
// @requires: 'authenticated-user'
service materialcreationSrv {
@odata.draft.enabled
    entity Materials as projection on my.Materials;

    entity MaterialRequests as projection on my.MaterialRequests
    // actions {

    //     action approve() returns String;

    //     action reject() returns String;

    // };
    action createMaterial(
        prompt : String
    ) returns String;
    action approveMaterial(ID : UUID) returns String;

    action rejectMaterial(ID : UUID) returns String;
  
 }