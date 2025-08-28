// Enhanced accountDetailPage.js with Navigation Support
import { LightningElement, api, track, wire } from 'lwc';
import { getRecord, updateRecord } from 'lightning/uiRecordApi';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { NavigationMixin } from 'lightning/navigation';
import { refreshApex } from '@salesforce/apex';
import getPartnerHealthScore from '@salesforce/apex/AccountDetailController.getPartnerHealthScore';
import getStores from '@salesforce/apex/AccountDetailController.getStores';
import getServiceEngagements from '@salesforce/apex/AccountDetailController.getServiceEngagements';
import ACCOUNT_OBJECT from '@salesforce/schema/Account';
import ID_FIELD from '@salesforce/schema/Account.Id';
import NAME_FIELD from '@salesforce/schema/Account.Name';
import ANNUAL_REVENUE_FIELD from '@salesforce/schema/Account.AnnualRevenue';
import PARTNER_STATUS_FIELD from '@salesforce/schema/Account.Partner_Status__c';
import REGION_FIELD from '@salesforce/schema/Account.Region__c';
import PRIMARY_CONTACT_FIELD from '@salesforce/schema/Account.Primary_Contact__c';
import TOTAL_ARTISTS from '@salesforce/schema/Account.Total_Artists__c';
import TYPE from '@salesforce/schema/Account.Type';
import PARTNER_TIER from '@salesforce/schema/Account.Partner_Tier__c';


const ACCOUNT_FIELDS = [
    NAME_FIELD,
    TYPE,
    ANNUAL_REVENUE_FIELD,
    PARTNER_STATUS_FIELD,
    REGION_FIELD,
    PRIMARY_CONTACT_FIELD,
    TOTAL_ARTISTS,
    PARTNER_TIER
];

export default class AccountAppPage extends NavigationMixin(LightningElement) {
    @api recordId;
    @track isEditMode = false;
    @track accountData = {};
    @track partnerHealthScore = {};
    @track stores = [];
    @track serviceEngagements = [];
    @track isLoading = false;
    @track error = null;
    
    wiredAccountResult;
    wiredHealthScoreResult;
    wiredStoresResult;
    wiredServiceEngagementsResult;

    // Wire Account data
    @wire(getRecord, { recordId: '$recordId', fields: ACCOUNT_FIELDS })
    wiredAccount(result) {
        this.wiredAccountResult = result;
        if (result.data) {
            this.accountData = {
                Id: result.data.id,
                Name: result.data.fields.Name.value,
                AnnualRevenue: result.data.fields.AnnualRevenue.value,
                Partner_Status__c: result.data.fields.Partner_Status__c.value,
                Region__c: result.data.fields.Region__c.value,
                Primary_Contact__c: result.data.fields.Primary_Contact__c.value,
                Total_Artists__c: result.data.fields.Total_Artists__c.value,
                Type: result.data.fields.Type.value,
                Partner_Tier__c: result.data.fields.Partner_Tier__c.value
            };
            this.error = null;
        } else if (result.error) {
            this.error = 'Error loading account data: ' + result.error.body.message;
            this.showToast('Error', this.error, 'error');
        }
    }

    // Wire Partner Health Score
    @wire(getPartnerHealthScore, { accountId: '$recordId' })
    wiredPartnerHealthScore(result) {
        this.wiredHealthScoreResult = result;
        if (result.data) {
            this.partnerHealthScore = result.data;
        } else if (result.error) {
            console.error('Error loading Partner Health Score:', result.error);
        }
    }

    // Wire Stores
    @wire(getStores, { accountId: '$recordId' })
    wiredStores(result) {
        this.wiredStoresResult = result;
        if (result.data) {
            this.stores = result.data;
        } else if (result.error) {
            console.error('Error loading Stores:', result.error);
        }
    }

    // Wire Service Engagements
    @wire(getServiceEngagements, { accountId: '$recordId' })
    wiredServiceEngagements(result) {
        this.wiredServiceEngagementsResult = result;
        if (result.data) {
            this.serviceEngagements = result.data;
        } else if (result.error) {
            console.error('Error loading Service Engagements:', result.error);
        }
    }


    get partnerTierClass() {
    const tier = this.accountData.Partner_Tier__c;  // Changed from Partner_Status__c to Partner_Tier__c
    switch (tier) {
        case 'Premium':  // Changed to uppercase to match your data
            return 'tier-premium';
        case 'Standard':  // Changed to uppercase
            return 'tier-standard';
        default:
            return 'tier-standard';  // Changed default to tier-standard
    }
}

    get partnerStatusClass() {
    const status = this.accountData.Partner_Status__c;
    switch (status) {
        case 'Active':
            return 'status-active';
        case 'Prospect':
            return 'status-prospect';
        case 'At Risk':
            return 'status-at-risk';
        case 'Churned':
            return 'status-churned';
        case 'Inactive':
            return 'status-inactive';
        default:
            return 'status-inactive';
    }
}

    
    get healthScoreClass() {
        const score = this.partnerHealthScore.Score__c;
        if (score >= 80) return 'health-score excellent';
        if (score >= 60) return 'health-score good';
        if (score >= 40) return 'health-score average';
        return 'health-score poor';
    }

    get healthScoreLabel() {
        const score = this.partnerHealthScore.Score__c;
        if (score >= 80) return 'Excellent Health';
        if (score >= 60) return 'Good Health';
        if (score >= 40) return 'Average Health';
        return 'Poor Health';
    }

    get riskFlagClass() {
        const risk = this.partnerHealthScore.Risk_Flag__c;
        return risk === 'Low' ? 'risk-flag low' : 'risk-flag high';
    }

    get formattedRevenue() {
        if (this.accountData.AnnualRevenue) {
            return new Intl.NumberFormat('en-AU', {
                style: 'currency',
                currency: 'AUD'
            }).format(this.accountData.AnnualRevenue);
        }
        return '';
    }

    // Event handlers
    handleEdit() {
        this.isEditMode = true;
    }

    handleCancel() {
        this.isEditMode = false;
        // Reset form data
        refreshApex(this.wiredAccountResult);
    }

    // Replace your existing handleSave method with this corrected version

handleSave(event) {
    event.preventDefault();
    this.isLoading = true;
    
    // Get the record edit form
    const recordEditForm = this.template.querySelector('lightning-record-edit-form');
    
    if (recordEditForm) {
        // Let the lightning-record-edit-form handle the save
        recordEditForm.submit();
    } else {
        this.isLoading = false;
        this.showToast('Error', 'Unable to find form to save', 'error');
    }
}

// Add this new method to handle successful save
handleSuccess(event) {
    this.isLoading = false;
    this.isEditMode = false;
    this.showToast('Success', 'Account updated successfully', 'success');
    
    // Refresh the account data
    refreshApex(this.wiredAccountResult);
}

// Add this new method to handle save errors
handleError(event) {
    this.isLoading = false;
    const errorMessage = event.detail.detail || event.detail.message || 'Unknown error occurred';
    this.showToast('Error', 'Error updating account: ' + errorMessage, 'error');
}

   handleNewPartner() {
        this[NavigationMixin.Navigate]({
            type: 'standard__objectPage',
            attributes: {
                objectApiName: 'Account',
                actionName: 'new'
            }
        });
    }

    handleNewStore() {
        this[NavigationMixin.Navigate]({
            type: 'standard__objectPage',
            attributes: {
                objectApiName: 'Store__c',
                actionName: 'new'
            },
            state: {
                defaultFieldValues: `Account__c=${this.recordId}`
            }
        });
    }

    handleAddService() {
        this[NavigationMixin.Navigate]({
            type: 'standard__objectPage',
            attributes: {
                objectApiName: 'Service_Engagement__c',
                actionName: 'new'
            },
            state: {
                defaultFieldValues: `Account__c=${this.recordId}`
            }
        });
    }

    // Navigation handlers
    handleStoreNavigation(event) {
        const storeId = event.target.dataset.id;
        this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: {
                recordId: storeId,
                actionName: 'view'
            }
        });
    }

    handleServiceNavigation(event) {
        const serviceId = event.target.dataset.id;
        this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: {
                recordId: serviceId,
                actionName: 'view'
            }
        });
    }

    handleContactNavigation() {
        if (this.accountData.Primary_Contact__c) {
            this[NavigationMixin.Navigate]({
                type: 'standard__recordPage',
                attributes: {
                    recordId: this.accountData.Primary_Contact__c,
                    actionName: 'view'
                }
            });
        }
    }

    showToast(title, message, variant) {
        const evt = new ShowToastEvent({
            title: title,
            message: message,
            variant: variant
        });
        this.dispatchEvent(evt);
    }

    // Refresh all data
    async refreshAllData() {
        try {
            await Promise.all([
                refreshApex(this.wiredAccountResult),
                refreshApex(this.wiredHealthScoreResult),
                refreshApex(this.wiredStoresResult),
                refreshApex(this.wiredServiceEngagementsResult)
            ]);
        } catch (error) {
            console.error('Error refreshing data:', error);
        }
    }
}