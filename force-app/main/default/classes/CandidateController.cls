public with sharing class CandidateController {

    @AuraEnabled(cacheable=false)
    public static Id upsertCandidate(Id candidateId, String firstName, String lastName, String email) {
        // Basic validations
        if (String.isBlank(firstName)) {
            throw new AuraHandledException('First Name is required.');
        }
        if (String.isBlank(lastName)) {
            throw new AuraHandledException('Last Name is required.');
        }
        if (String.isBlank(email)) {
            throw new AuraHandledException('Email is required.');
        }

        // Map to fields using API names FirstName__c / LastName__c / Email__c
        Candidate__c record = (candidateId != null) ? new Candidate__c(Id = candidateId) : new Candidate__c();
        record.FirstName__c = firstName.trim();
        record.LastName__c  = lastName.trim();
        record.Email__c     = email.trim();
        record.Name = record.FirstName__c + ' ' + record.LastName__c;

        upsert record;
        return record.Id;
    }


    /**
     * Link an existing ContentDocument (created via lightning-file-upload) to the Candidate record.
     * lightning-file-upload creates ContentVersion/ContentDocument automatically.
     * This method ensures a ContentDocumentLink exists to the Candidate__c record if needed
     * (some Experience Cloud contexts already link using record-id, this is a helper if you want to add more logic).
     */
    @AuraEnabled
    public static void linkFileToCandidate(Id candidateId, Id contentDocumentId) {
        if (candidateId == null || contentDocumentId == null) {
            throw new AuraHandledException('Missing candidate or file id.');
        }

        // Ensure the link doesn't already exist
        List<ContentDocumentLink> existing = [
            SELECT Id
            FROM ContentDocumentLink
            WHERE ContentDocumentId = :contentDocumentId
              AND LinkedEntityId = :candidateId
            LIMIT 1
        ];
        if (existing.isEmpty()) {
            ContentDocumentLink cdl = new ContentDocumentLink(
                ContentDocumentId = contentDocumentId,
                LinkedEntityId = candidateId,
                ShareType = 'V', // View only
                Visibility = 'AllUsers'
            );
            insert cdl;
        }
    }
}
